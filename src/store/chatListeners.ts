import { createListenerMiddleware } from '@reduxjs/toolkit';
import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, switchConversation, deleteConversation, newConversation, Conversation } from './chatSlice';
import { chatStream, OllamaMessage } from '../lib/ollama';

export const chatListenerMiddleware = createListenerMiddleware();

// Module-scoped controller map for true aborts
const controllerMap = new Map<string, AbortController>();

// Conversation persistence helpers
const CONVERSATIONS_STORAGE_KEY = 'highwind-conversations';

const saveConversationsToStorage = (conversations: Record<string, Conversation>) => {
  try {
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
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
          messages,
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
            messages: conv.messages,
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

      // Build history ending with the latest user message only; include prior context
      const history: OllamaMessage[] = messages.map((m: any) => ({
        role: m.isUser ? 'user' : 'assistant',
        content: m.text,
      }));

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
          
          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        },
        onError: (err) => {
          listenerApi.dispatch(setError(err instanceof Error ? err.message : 'Failed to stream from Ollama'));
          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'failed' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        }
      });
    } catch (error) {
      listenerApi.dispatch(setError(error instanceof Error ? error.message : 'Failed to send message'));
      listenerApi.dispatch(updateMessageStatus({ id: message.id, status: 'failed' }));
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

// Load conversations from localStorage on app start
export const loadPersistedConversations = () => {
  return loadConversationsFromStorage();
};
