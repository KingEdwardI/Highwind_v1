// Message-related listeners - streaming, tool calls, and message handling

import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, setMessageError } from '../chatSlice';
import { chatStream, OllamaMessage } from '../../lib/ollama';
import { listToolDefs } from '../../tools/registry';
import { detectToolCalls } from '../../lib/toolCall';
import { invokeTool } from '../toolSlice';
import { OLLAMA_BASE_URL } from '../../lib/config';
import type { RootState } from '../index';
import { controllerMap, extractErrorDetails } from './shared';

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
      const { selectedModel, messages, activeAbortId } = state.chat;
      const { chat: chatSettings } = state.settings.settings;

      // Prevent concurrent generations unless canceled
      if (activeAbortId) {
        listenerApi.dispatch(setError('Another response is in progress. Cancel it first.'));
        return;
      }

      const openAIModels = new Set(['gpt-4o-mini','gpt-4o','gpt-4-turbo']);
      const isOpenAI = openAIModels.has(selectedModel);
      if (isOpenAI) return; // leave OpenAI for later

      // Build history: include prior context but strip assistant error messages from context sent to the model
      // Prepend a lightweight system hint that tools exist, with a simple call format
      const toolDefs = listToolDefs();
      const toolsInstruction = toolDefs.length > 0
        ? `You can call tools by emitting a single <call tool="TOOL_NAME">{JSON_ARGS}</call> block when appropriate. Available tools: ` +
          toolDefs.map(t => `${t.name} - ${t.description}`).join('; ')
        : '';

      const history: OllamaMessage[] = (
        (toolsInstruction
          ? [{ role: 'system', content: toolsInstruction } as OllamaMessage]
          : []
        ).concat(
          messages
            .filter((m: unknown) => {
              const message = m as Record<string, unknown>;
              // Filter out error messages from being sent to assistant
              if (!message) return false;
              
              // Keep all user messages
              if (message.isUser) return true;
              
              // Filter out tool messages to avoid polluting context
              if (message.kind === 'tool') return false;
              
              // Filter out assistant messages that are errors
              if (message.isUser === false) {
                // Remove messages with Error model
                if (message.model === 'Error') return false;
                
                // Remove messages with failed status
                if (message.status === 'failed') return false;
                
                // Remove messages that have error details
                if (message.errorDetails) return false;
              }
              
              return true;
            })
            .map((m: unknown) => {
              const message = m as Record<string, unknown>;
              return {
                role: message.isUser ? 'user' : 'assistant',
                content: message.text as string,
              };
            })
        )
      ) as OllamaMessage[];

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
      const startTime = Date.now();
      
      await chatStream({
        baseUrl,
        model: selectedModel,
        messages: history,
        options: {
          temperature: chatSettings.temperature,
          num_predict: chatSettings.maxTokens,
        },
        signal: controller.signal,
        onDelta: (delta) => {
          listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
        },
        onRawLine: (obj) => {
          lastRaw = obj;
        },
        onDone: (summary) => {
          if (lastRaw !== null) {
            listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: lastRaw }));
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
          const calls = detectToolCalls(text);

          if (calls.length > 0) {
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
