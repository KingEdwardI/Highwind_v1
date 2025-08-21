import { createListenerMiddleware } from '@reduxjs/toolkit';
import axios from 'axios';
import { 
  requestOllamaModels, 
  receiveOllamaModels, 
  failOllamaModels, 
  extractOllamaModelNames,
  requestOpenAIModels,
  receiveOpenAIModels,
  failOpenAIModels,
  extractOpenAIModelNames,
  requestAnthropicModels,
  receiveAnthropicModels,
  failAnthropicModels,
  setOllamaModelCapabilities,
  type OllamaModelCapabilities
} from './modelsSlice.ts';
import { OLLAMA_BASE_URL } from '../lib/config';
import type { RootState } from './index';

export const modelsListenerMiddleware = createListenerMiddleware();

// Narrow helpers
type UnknownRecord = Record<string, unknown>;
const isRecord = (v: unknown): v is UnknownRecord => typeof v === 'object' && v !== null && !Array.isArray(v);

const coerceNumber = (v: unknown): number | undefined => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.trim());
    if (Number.isFinite(n)) return n;
  }
  return undefined;
};

const parseParametersFromModelfile = (modelfile: string | undefined): Record<string, unknown> | undefined => {
  if (!modelfile || typeof modelfile !== 'string') return undefined;
  const params: Record<string, unknown> = {};
  const lines = modelfile.split(/\r?\n/);
  const paramRe = /^\s*PARAMETER\s+([\w.-]+)\s+(.+?)\s*$/i;
  for (const line of lines) {
    const m = line.match(paramRe);
    if (!m) continue;
    const key = m[1];
    const rawVal = m[2];
    const numVal = coerceNumber(rawVal);
    if (Object.prototype.hasOwnProperty.call(params, key)) {
      const existing = params[key];
      if (Array.isArray(existing)) {
        existing.push(numVal ?? rawVal);
      } else {
        params[key] = [existing, numVal ?? rawVal];
      }
    } else {
      params[key] = numVal ?? rawVal;
    }
  }
  return params;
};

const extractContextLength = (showData: unknown): number | undefined => {
  if (!isRecord(showData)) return undefined;
  const details = isRecord(showData.details) ? (showData.details as UnknownRecord) : undefined;
  const modelInfo = isRecord(showData.model_info) ? (showData.model_info as UnknownRecord) : undefined;
  const parameters = isRecord(showData.parameters) ? (showData.parameters as UnknownRecord) : undefined;

  // Preferred locations first
  const fromDetails = details && (coerceNumber(details.context_length) ?? coerceNumber((details as UnknownRecord).ctx));
  if (fromDetails) return fromDetails;

  const fromParams = parameters && coerceNumber(parameters.num_ctx);
  if (fromParams) return fromParams;

  const fromModelInfo = modelInfo && (coerceNumber(modelInfo.context_length) ?? coerceNumber(modelInfo.ctx) ?? coerceNumber(modelInfo.num_ctx));
  if (fromModelInfo) return fromModelInfo;

  // Fallback: parse Modelfile PARAMETER num_ctx
  const modelfile = typeof showData.modelfile === 'string' ? (showData.modelfile as string) : undefined;
  if (modelfile) {
    const m = modelfile.match(/PARAMETER\s+num_ctx\s+(\d+)/i);
    if (m) return Number(m[1]);
  }
  return undefined;
};

const extractParameters = (showData: unknown): Record<string, unknown> | undefined => {
  if (!isRecord(showData)) return undefined;
  // Some Ollama versions may return a structured parameters object
  const structured = isRecord(showData.parameters) ? (showData.parameters as UnknownRecord) : undefined;
  const fromModelfile = parseParametersFromModelfile(typeof showData.modelfile === 'string' ? (showData.modelfile as string) : undefined);
  if (structured && fromModelfile) {
    return { ...fromModelfile, ...structured };
  }
  return structured ?? fromModelfile;
};

modelsListenerMiddleware.startListening({
  actionCreator: requestOllamaModels,
  effect: async (_action, listenerApi) => {
    try {
      const { data } = await axios.get(`${OLLAMA_BASE_URL}/api/tags`, { headers: { 'Accept': 'application/json' } });
      const names = extractOllamaModelNames(data);
      listenerApi.dispatch(receiveOllamaModels(names));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error fetching Ollama models';
      listenerApi.dispatch(failOllamaModels(message));
    }
  },
});

modelsListenerMiddleware.startListening({
  actionCreator: requestOpenAIModels,
  effect: async (_action, listenerApi) => {
    try {
      // Get OpenAI API key from settings
      const state = listenerApi.getState() as RootState;
      const openaiApiKey = state.settings.settings.credentials.openaiApiKey;
      
      if (!openaiApiKey?.trim()) {
        listenerApi.dispatch(failOpenAIModels('OpenAI API key not configured'));
        return;
      }

      const { data } = await axios.get('https://api.openai.com/v1/models', {
        headers: { 
          'Authorization': `Bearer ${openaiApiKey}`,
          'Accept': 'application/json'
        },
        timeout: 10000,
      });
      
      const names = extractOpenAIModelNames(data);
      listenerApi.dispatch(receiveOpenAIModels(names));
    } catch (error) {
      let message = 'Unknown error fetching OpenAI models';
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          message = 'Invalid OpenAI API key';
        } else if (error.response?.status === 429) {
          message = 'OpenAI API rate limit exceeded';
        } else if (error.code === 'ECONNABORTED') {
          message = 'OpenAI API request timeout';
        } else {
          message = `OpenAI API error: ${error.response?.status || error.message}`;
        }
      } else if (error instanceof Error) {
        message = error.message;
      }
      listenerApi.dispatch(failOpenAIModels(message));
    }
  },
});

// Fetch capabilities for Ollama models after they're loaded
modelsListenerMiddleware.startListening({
  actionCreator: receiveOllamaModels,
  effect: async (action, listenerApi) => {
    const modelNames = action.payload;
    
    // Fetch capabilities for each model (limit to first 10 to avoid overwhelming the API)
    const modelsToCheck = modelNames.slice(0, 10);
    
    for (const modelName of modelsToCheck) {
      try {
        const resp = await axios.post(`${OLLAMA_BASE_URL}/api/show`,
          { name: modelName },
          {
            headers: { 'Content-Type': 'application/json' },
            timeout: 5000,
          }
        );

        const data = resp?.data;
        if (!data) continue;

        const capsArray: string[] = Array.isArray((data as any)?.capabilities) ? (data as any).capabilities as string[] : [];
        const ctxLen = extractContextLength(data);
        const parameters = extractParameters(data);

        const capability: OllamaModelCapabilities = {
          modelName,
          capabilities: capsArray,
          hasThinking: capsArray.includes('thinking'),
          contextLength: ctxLen,
          parameters,
        };

        listenerApi.dispatch(setOllamaModelCapabilities(capability));
      } catch (error) {
        // Silently fail for individual model capability fetches
        console.debug(`Failed to fetch capabilities for ${modelName}:`, error);
      }
    }
  },
});

modelsListenerMiddleware.startListening({
  actionCreator: requestAnthropicModels,
  effect: async (_action, listenerApi) => {
    try {
      // Note: Anthropic doesn't have a public models endpoint like OpenAI
      // For now, we'll use the static list but structure for future dynamic fetching
      const staticAnthropicModels = [
        'claude-3-5-sonnet-20241022',
        'claude-3-5-sonnet-20240620', 
        'claude-3-5-haiku-20241022',
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307'
      ];
      
      // Future: Could validate API key and fetch available models if endpoint becomes available
      const state = listenerApi.getState() as RootState;
      const anthropicApiKey = state.settings.settings.credentials.anthropicApiKey;
      
      if (!anthropicApiKey?.trim()) {
        listenerApi.dispatch(failAnthropicModels('Anthropic API key not configured'));
        return;
      }

      // For now, just return static models (future: dynamic API call)
      listenerApi.dispatch(receiveAnthropicModels(staticAnthropicModels));
      
    } catch (error) {
      let message = 'Unknown error fetching Anthropic models';
      if (error instanceof Error) {
        message = error.message;
      }
      listenerApi.dispatch(failAnthropicModels(message));
    }
  },
});
