import { createListenerMiddleware } from '@reduxjs/toolkit';
import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, switchConversation, deleteConversation, newConversation, Conversation, setMessageError, insertSystemMessage, clearMessages, devSetMessages, devUpdateMessage, devInsertMessageAt, devRemoveMessage } from './chatSlice';
import { chatStream, OllamaMessage } from '../lib/ollama';
import { listToolDefs } from '../tools/registry';
import { detectToolCalls } from '../lib/toolCall';
import { invokeTool } from './toolSlice';

export const chatListenerMiddleware = createListenerMiddleware();

// Module-scoped controller map for true aborts
const controllerMap = new Map<string, AbortController>();

// Conversation persistence helpers
const CONVERSATIONS_STORAGE_KEY = 'highwind-conversations';

// Convert unknown error into a structured, serializable object for UI
const extractErrorDetails = (error: unknown): Record<string, unknown> => {
  const details: Record<string, unknown> = {};
  if (error instanceof Error) {
    details.name = error.name;
    details.message = error.message;
    if (error.stack) details.stack = error.stack;
  } else if (typeof error === 'string') {
    details.message = error;
  } else if (typeof error === 'object' && error !== null) {
    try {
      // Shallow spread may bring useful enumerable props
      Object.assign(details, error as Record<string, unknown>);
    } catch {}
  }
  // Axios-like fields if present
  const anyErr = error as any;
  if (anyErr) {
    if (anyErr.code && typeof anyErr.code === 'string') details.code = anyErr.code;
    if (anyErr.response) {
      details.response = {
        status: anyErr.response.status,
        statusText: anyErr.response.statusText,
        data: anyErr.response.data,
        headers: anyErr.response.headers,
      };
    }
    if (anyErr.request && anyErr.request.url) {
      details.request = { url: anyErr.request.url };
    }
  }
  return details;
};

// Remove heavy/transient fields before persisting to localStorage
const sanitizeConversationsForStorage = (conversations: Record<string, Conversation>): Record<string, Conversation> => {
  const cleaned: Record<string, Conversation> = {};
  Object.entries(conversations).forEach(([id, conv]) => {
    cleaned[id] = {
      ...conv,
      messages: (conv.messages || []).map((m: any) => {
        const { raw, errorDetails, ...rest } = m || {};
        return rest;
      })
    } as Conversation;
  });
  return cleaned;
};

const saveConversationsToStorage = (conversations: Record<string, Conversation>) => {
  try {
    const sanitized = sanitizeConversationsForStorage(conversations);
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (error) {
    console.warn('Failed to persist conversations to localStorage:', error);
  }
};

const migrateOldMessages = (): Record<string, Conversation> => {
  try {
    const oldMessages = localStorage.getItem('chat-messages');
    if (oldMessages) {
      const messages = JSON.parse(oldMessages);
      if (Array.isArray(messages) && messages.length > 0) {
        const now = new Date().toISOString();
        const conversationId = Date.now().toString();
        const conversation: Conversation = {
          id: conversationId,
          title: new Date().toLocaleString(),
          messages: (messages as any[]).map((m: any) => { const { raw, errorDetails, ...rest } = m || {}; return rest; }),
          createdAt: now,
          lastActivity: now,
          totalTokens: messages.reduce((total: number, msg: any) => total + (msg.tokens || 0), 0),
          selectedModel: 'llama2',
        };
        
        // Remove old data and save new format
        localStorage.removeItem('chat-messages');
        const conversations = { [conversationId]: conversation };
        saveConversationsToStorage(conversations);
        console.log('Migrated old chat messages to new conversation format');
        return conversations;
      }
    }
  } catch (error) {
    console.warn('Failed to migrate old messages:', error);
  }
  return {};
};

const loadConversationsFromStorage = (): Record<string, Conversation> => {
  try {
    const stored = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (stored) {
      const conversations = JSON.parse(stored);
      // Validate the structure and ensure all required fields exist
      const validatedConversations: Record<string, Conversation> = {};
      Object.entries(conversations).forEach(([id, conv]: [string, any]) => {
        if (conv && typeof conv === 'object' && conv.id && conv.messages && Array.isArray(conv.messages)) {
          validatedConversations[id] = {
            id: conv.id,
            title: conv.title || new Date(conv.createdAt || Date.now()).toLocaleString(),
            messages: (conv.messages || []).map((m: any) => { const { raw, errorDetails, ...rest } = m || {}; return rest; }),
            createdAt: conv.createdAt || new Date().toISOString(),
            lastActivity: conv.lastActivity || conv.createdAt || new Date().toISOString(),
            totalTokens: conv.totalTokens || 0,
            selectedModel: conv.selectedModel || 'llama2',
          };
        }
      });
      return validatedConversations;
    } else {
      // Try to migrate old format
      return migrateOldMessages();
    }
  } catch (error) {
    console.warn('Failed to load conversations from localStorage:', error);
    // Try to migrate old format as fallback
    return migrateOldMessages();
  }
  return {};
};

// Listen for new user messages and handle side effects
chatListenerMiddleware.startListening({
  actionCreator: addMessage,
  effect: async (action, listenerApi) => {
    const message = action.payload;
    
    // Auto-create conversation if none exists and this is a user message
    if (message.isUser) {
      const state = listenerApi.getState() as any;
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

      const state = listenerApi.getState() as any;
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
            .filter((m: any) => {
              // Filter out error messages from being sent to assistant
              if (!m) return false;
              
              // Keep all user messages
              if (m.isUser) return true;
              
              // Filter out assistant messages that are errors
              if (m.isUser === false) {
                // Remove messages with Error model
                if (m.model === 'Error') return false;
                
                // Remove messages with failed status
                if (m.status === 'failed') return false;
                
                // Remove messages that have error details
                if (m.errorDetails) return false;
              }
              
              return true;
            })
            .map((m: any) => ({
              role: m.isUser ? 'user' : 'assistant',
              content: m.text,
            }))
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

      const baseUrl = 'http://localhost:11434';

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
          const stateNow = listenerApi.getState() as any;
          const assistantMsg = stateNow.chat.messages.find((m: any) => m.id === assistantId);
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
      const state = listenerApi.getState() as any;
      const lastMsg = [...state.chat.messages].reverse().find((m: any) => !m.isUser);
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
});

// Handle cancel action by aborting the current stream
chatListenerMiddleware.startListening({
  actionCreator: cancelResponse,
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as any;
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
});

// Persist conversations to localStorage when conversations change
const persistConversations = (_action: any, listenerApi: any) => {
  const state = listenerApi.getState();
  const conversations = (state as any).chat.conversations;
  saveConversationsToStorage(conversations);
};

// Handle system message injection for new conversations
chatListenerMiddleware.startListening({
  actionCreator: createConversation,
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as any;
    const settings = state.settings?.settings;
    
    if (settings?.chat?.systemMessage?.enabled && settings?.chat?.systemMessage?.defaultPrompt) {
      // Inject system message after conversation creation
      listenerApi.dispatch(insertSystemMessage({ 
        content: settings.chat.systemMessage.defaultPrompt,
        replaceExisting: false
      }));
    }
  }
});

chatListenerMiddleware.startListening({
  actionCreator: newConversation,
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as any;
    const settings = state.settings?.settings;
    
    if (settings?.chat?.systemMessage?.enabled && settings?.chat?.systemMessage?.defaultPrompt) {
      // Inject system message after conversation creation
      listenerApi.dispatch(insertSystemMessage({ 
        content: settings.chat.systemMessage.defaultPrompt,
        replaceExisting: false
      }));
    }
  }
});

// Listen for all conversation-related changes and persist
chatListenerMiddleware.startListening({
  actionCreator: addMessage,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: updateMessageStatus,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: updateMessageMetrics,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: appendToMessageText,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: createConversation,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: switchConversation,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: deleteConversation,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: newConversation,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: insertSystemMessage,
  effect: persistConversations,
});

// Persist when messages are cleared via the UI (trash button)
chatListenerMiddleware.startListening({
  actionCreator: clearMessages,
  effect: persistConversations,
});

// Persist when dev/inspector mutates conversation
chatListenerMiddleware.startListening({
  actionCreator: devSetMessages,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: devUpdateMessage,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: devInsertMessageAt,
  effect: persistConversations,
});

chatListenerMiddleware.startListening({
  actionCreator: devRemoveMessage,
  effect: persistConversations,
});

// Load conversations from localStorage on app start
export const loadPersistedConversations = () => {
  return loadConversationsFromStorage();
};
