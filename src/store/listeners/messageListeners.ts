// Message-related listeners - streaming, tool calls, and message handling

import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, setMessageError, setMessageToolCalls } from '../chatSlice';
import { chatStream, OllamaMessage } from '../../lib/ollama';
import { listToolDefs } from '../../tools/registry';
import { buildOllamaToolingSystemPrompt } from '../../tools/providerAdapters/ollama';
import { detectToolCalls } from '../../lib/toolCall';
import { invokeTool } from '../toolSlice';
import { OLLAMA_BASE_URL } from '../../lib/config';
import type { RootState } from '../index';
import { controllerMap, extractErrorDetails } from './shared';
import { filterValidMessages, toOllamaMessage, hasItems, isOpenAIModel } from '../../lib/ramda-utils';

// Listen for new user messages and handle chat streaming
export const addMessageListener = {
  actionCreator: addMessage,
  effect: async (action: any, listenerApi: any) => {
    const message = action.payload;
    
    // Auto-create conversation if none exists and this is a user message
    if (message.isUser) {
      const state = listenerApi.getState() as RootState;
      if (!state.chat.currentConversationId) {
        listenerApi.dispatch(createConversation({}));
      }
    }
    
    // Only handle user messages for chat streaming (AI responses will be handled separately)
    if (!message.isUser) return;
    
    // Set loading state
    listenerApi.dispatch(setLoading(true));
    listenerApi.dispatch(setError(null));
    
    try {
      // Update message status to sent
      listenerApi.dispatch(updateMessageStatus({ id: message.id, status: 'sent' }));

      const state = listenerApi.getState() as RootState;
      const { selectedModel, messages, activeAbortId, currentConversationId } = state.chat;
      const { chat: chatSettings } = state.settings.settings;
      const { dev: devState } = state;

      // Prevent concurrent generations unless canceled
      if (activeAbortId) {
        listenerApi.dispatch(setError('Another response is in progress. Cancel it first.'));
        return;
      }

      // Skip processing for OpenAI models (handled elsewhere)
      if (isOpenAIModel(selectedModel)) return;

      // Build history: optionally add an XML tool-call system prompt
      const toolDefs = listToolDefs();
      const useXmlPrompt = currentConversationId ? (devState.profiles[currentConversationId]?.defaults.useOllamaXmlPrompt ?? true) : true;
      const toolsInstruction = hasItems(toolDefs) && useXmlPrompt
        ? buildOllamaToolingSystemPrompt(toolDefs as any)
        : '';

      const history: OllamaMessage[] = [
        // Add system message if tools are available
        ...(toolsInstruction
          ? [{ role: 'system', content: toolsInstruction } as OllamaMessage]
          : []
        ),
        // Use Ramda utilities for clean, functional message filtering and transformation
        ...filterValidMessages(messages).map(toOllamaMessage)
      ];

      // Placeholder assistant message
      const assistantId = Date.now().toString();
      listenerApi.dispatch(addMessage({
        id: assistantId,
        text: '',
        isUser: false,
        timestamp: new Date().toISOString(),
        status: 'sending',
        model: selectedModel,
      }));

      // Track AbortController in a module map for true abort
      const controller = new AbortController();
      controllerMap.set(assistantId, controller);
      listenerApi.dispatch(setActiveAbortId(assistantId));

      const baseUrl = OLLAMA_BASE_URL;

      let lastRaw: unknown = null;
      let lineCount = 0;
      const startTime = Date.now();
      
      await chatStream({
        baseUrl,
        model: selectedModel,
        messages: history,
        options: {
          temperature: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.temperature ?? chatSettings.temperature : chatSettings.temperature,
          num_predict: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.maxTokens ?? chatSettings.maxTokens : chatSettings.maxTokens,
          top_p: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topP : undefined,
          top_k: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topK : undefined,
        },
        signal: controller.signal,
        onDelta: (delta) => {
          listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
        },
        onRawLine: (obj) => {
          lastRaw = obj;
          lineCount += 1;
          // Only store raw chunks if the setting is enabled
          if (state.settings?.settings?.chat?.storeRawChunks) {
            listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: obj }));
          }
        },
        onDone: (summary) => {
          // Push a final aggregate chunk summarizing the stream (only if raw chunks are enabled)
          if (state.settings?.settings?.chat?.storeRawChunks) {
            listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: {
              aggregate: true,
              provider: 'ollama',
              lineCount,
              last: lastRaw ?? null,
              summary,
            }}));
          }
          
          // Capture timing and token metrics
          const responseTime = Date.now() - startTime;
          const tokens = summary.evalCount || 0;
          
          listenerApi.dispatch(updateMessageMetrics({ 
            id: assistantId, 
            tokens, 
            responseTime 
          }));
          
          // If the assistant emitted any tool calls, dispatch them now
          const stateNow = listenerApi.getState() as RootState;
          const assistantMsg = stateNow.chat.messages.find((m) => m.id === assistantId);
          const text: string = assistantMsg?.text || '';
          
          // Use comprehensive parser - try both text and any structured response data
          const calls = detectToolCalls({
            text,
            // Future: also pass response object from OpenAI API calls
            toolCalls: [],
            response: null
          });

          if (hasItems(calls)) {
            // Store detected tool calls on the assistant message for persistence/inspection
            listenerApi.dispatch(setMessageToolCalls({ id: assistantId, toolCalls: calls }));
            console.log(`🔧 Detected ${calls.length} tool calls:`, calls.map(c => `${c.name} (${c.format})`));
            let seq = 0;
            for (const call of calls) {
              const toolMsgId = `${assistantId}:tool:${call.name}:${Date.now()}:${seq++}`;
              listenerApi.dispatch(invokeTool({
                id: toolMsgId,
                name: call.name,
                args: call.args,
                timestamp: new Date().toISOString(),
                initiatedBy: 'assistant',
              }));
            }
          }

          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        },
        onError: (err) => {
          const errMsg = err instanceof Error ? err.message : 'Failed to stream from Ollama';
          listenerApi.dispatch(setError(errMsg));
          // Mark the placeholder assistant message as failed with details (avoid double message)
          listenerApi.dispatch(setMessageError({ id: assistantId, message: errMsg, details: extractErrorDetails(err) }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        }
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to send message';
      listenerApi.dispatch(setError(errMsg));
      // Mark the last assistant placeholder if exists; otherwise create a minimal assistant error
      const state = listenerApi.getState() as RootState;
      const lastMsg = [...state.chat.messages].reverse().find((m) => !m.isUser);
      if (lastMsg) {
        listenerApi.dispatch(setMessageError({ id: lastMsg.id, message: errMsg, details: extractErrorDetails(error) }));
      } else {
        listenerApi.dispatch(addMessage({
          id: `${message.id}-error`,
          text: `Error: ${errMsg}`,
          isUser: false,
          timestamp: new Date().toISOString(),
          status: 'failed',
          model: 'Error',
          errorDetails: extractErrorDetails(error),
        }));
      }
    } finally {
      listenerApi.dispatch(setLoading(false));
    }
  },
};

// Handle cancel action by aborting the current stream
export const cancelResponseListener = {
  actionCreator: cancelResponse,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const abortId = state.chat.activeAbortId;
    if (!abortId) return;
    // Abort the actual network request
    controllerMap.get(abortId)?.abort();
    controllerMap.delete(abortId);
    // Mark as failed and reset
    listenerApi.dispatch(updateMessageStatus({ id: abortId, status: 'failed' }));
    // Append a small system line indicating cancellation
    listenerApi.dispatch(addMessage({
      id: `${abortId}-canceled`,
      text: 'Generation canceled',
      isUser: false,
      timestamp: new Date().toISOString(),
      status: 'sent',
      model: 'System',
    }));
    listenerApi.dispatch(setActiveAbortId(null));
    listenerApi.dispatch(setLoading(false));
  }
};
