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
        const { data } = await axios.post(`${OLLAMA_BASE_URL}/api/show`, 
          { name: modelName },
          { 
            headers: { 'Content-Type': 'application/json' },
            timeout: 5000,
          }
        );
        
        if (data && Array.isArray(data.capabilities)) {
          const capabilities: OllamaModelCapabilities = {
            modelName,
            capabilities: data.capabilities,
            hasThinking: data.capabilities.includes('thinking'),
          };
          
          listenerApi.dispatch(setOllamaModelCapabilities(capabilities));
        }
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
