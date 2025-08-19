import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import * as R from 'ramda';

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string; // Store as ISO string
  status?: 'sending' | 'sent' | 'failed';
  kind?: 'chat' | 'tool' | 'system';
  model?: string;
  tokens?: number;
  responseTime?: number;
  raw?: unknown[]; // raw streamed chunks for debug/JSON view
  errorDetails?: unknown; // transient diagnostic info
}

export interface Conversation {
  id: string;
  title: string; // timestamp for now, TODO: auto-generate meaningful titles
  messages: Message[];
  createdAt: string;
  lastActivity: string;
  totalTokens: number;
  selectedModel: string;
}

export interface ChatState {
  // Multi-conversation support
  conversations: Record<string, Conversation>;
  currentConversationId: string | null;
  
  // Current conversation state (for backwards compatibility and convenience)
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  selectedModel: string;
  totalTokens: number;
  isTyping: boolean;
  lastActivity: string | null; // Store as ISO string
  activeAbortId: string | null;
  logs: string[];
}

const initialState: ChatState = {
  conversations: {},
  currentConversationId: null,
  messages: [],
  isLoading: false,
  error: null,
  selectedModel: 'llama2',
  totalTokens: 0,
  isTyping: false,
  lastActivity: null,
  activeAbortId: null,
  logs: [],
};

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    // Dev/Inspector: set entire message array (dangerous, but useful for debugging)
    devSetMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
      state.lastActivity = new Date().toISOString();
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: state.lastActivity,
          };
        }
      }
    },
    // Dev/Inspector: update a single message by id
    devUpdateMessage: (state, action: PayloadAction<{ id: string; changes: Partial<Message> }>) => {
      const { id, changes } = action.payload;
      state.messages = state.messages.map(m => m.id === id ? { ...m, ...changes } : m);
      state.lastActivity = new Date().toISOString();
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: state.lastActivity,
          };
        }
      }
    },
    // Dev/Inspector: insert a message at index
    devInsertMessageAt: (state, action: PayloadAction<{ index: number; message: Message }>) => {
      const { index, message } = action.payload;
      const messagesCopy = [...state.messages];
      messagesCopy.splice(Math.max(0, Math.min(index, messagesCopy.length)), 0, message);
      state.messages = messagesCopy;
      state.lastActivity = new Date().toISOString();
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: state.lastActivity,
          };
        }
      }
    },
    // Dev/Inspector: remove a message by id
    devRemoveMessage: (state, action: PayloadAction<string>) => {
      state.messages = state.messages.filter(m => m.id !== action.payload);
      state.lastActivity = new Date().toISOString();
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: state.lastActivity,
          };
        }
      }
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      state.messages = R.append(action.payload, state.messages);
      state.lastActivity = new Date().toISOString();
      if (action.payload.tokens) {
        state.totalTokens += action.payload.tokens;
      }
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: state.lastActivity,
            totalTokens: state.totalTokens,
          };
        }
      }
    },
    appendToMessageText: (state, action: PayloadAction<{ id: string; delta: string }>) => {
      const { id, delta } = action.payload;
      state.messages = state.messages.map((msg) => {
        if (msg.id !== id) return msg;
        if (msg.status !== 'sending') return msg; // lock message once not sending
        return { ...msg, text: (msg.text || '') + delta };
      });
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: new Date().toISOString(),
          };
        }
      }
    },
    pushRawChunk: (state, action: PayloadAction<{ id: string; chunk: unknown }>) => {
      const { id, chunk } = action.payload;
      state.messages = state.messages.map((msg) => {
        if (msg.id !== id) return msg;
        if (msg.status !== 'sending') return msg; // lock message once not sending
        return { ...msg, raw: [...(msg.raw || []), chunk] };
      });
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
          };
        }
      }
    },
    setMessageErrorDetails: (state, action: PayloadAction<{ id: string; details: unknown }>) => {
      const { id, details } = action.payload;
      state.messages = state.messages.map((msg) =>
        msg.id === id
          ? {
              ...msg,
              errorDetails: details,
            }
          : msg
      );
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
          };
        }
      }
    },
    updateMessageStatus: (state, action: PayloadAction<{ id: string; status: Message['status'] }>) => {
      const { id, status } = action.payload;
      state.messages = R.map(
        (msg) => msg.id === id ? R.assoc('status', status, msg) : msg,
        state.messages
      );
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
          };
        }
      }
    },
    updateMessageMetrics: (state, action: PayloadAction<{ id: string; tokens?: number; responseTime?: number }>) => {
      const { id, tokens, responseTime } = action.payload;
      state.messages = state.messages.map((msg) =>
        msg.id === id ? { ...msg, tokens, responseTime } : msg
      );
      
      // Update total tokens if tokens were provided
      if (tokens) {
        state.totalTokens += tokens;
      }
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            totalTokens: state.totalTokens,
          };
        }
      }
    },
    setMessageError: (state, action: PayloadAction<{ id: string; message: string; details?: unknown }>) => {
      const { id, message, details } = action.payload;
      state.messages = state.messages.map((msg) =>
        msg.id === id
          ? {
              ...msg,
              text: `Error: ${message}`,
              status: 'failed',
              model: 'Error',
              errorDetails: details,
            }
          : msg
      );
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
          };
        }
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearMessages: (state) => {
      state.messages = [];
      state.totalTokens = 0;
      state.lastActivity = null;
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: [],
            totalTokens: 0,
            lastActivity: new Date().toISOString(),
          };
        }
      }
    },
    setSelectedModel: (state, action: PayloadAction<string>) => {
      state.selectedModel = action.payload;
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            selectedModel: action.payload,
          };
        }
      }
    },
    setIsTyping: (state, action: PayloadAction<boolean>) => {
      state.isTyping = action.payload;
    },
    setActiveAbortId: (state, action: PayloadAction<string | null>) => {
      state.activeAbortId = action.payload;
    },
    pushLog: (state, action: PayloadAction<string>) => {
      state.logs = [...state.logs, action.payload].slice(-500);
    },
    clearLogs: (state) => {
      state.logs = [];
    },
    cancelResponse: (_state) => {
      // No-op reducer; effect handled by listener. Keep state to reflect UI.
    },
    // Conversation management actions
    createConversation: (state, action: PayloadAction<{ model?: string } | undefined>) => {
      const now = new Date().toISOString();
      const conversationId = Date.now().toString();
      const selectedModel = action.payload?.model || state.selectedModel;
      
      // Save current conversation if it exists and has messages
      if (state.currentConversationId && state.messages.length > 0) {
        state.conversations[state.currentConversationId] = {
          ...state.conversations[state.currentConversationId],
          messages: state.messages,
          lastActivity: state.lastActivity || now,
          totalTokens: state.totalTokens,
          selectedModel: state.selectedModel,
        };
      }
      
      // Create new conversation
      const newConversation: Conversation = {
        id: conversationId,
        title: new Date().toLocaleString(), // timestamp as title for now
        messages: [],
        createdAt: now,
        lastActivity: now,
        totalTokens: 0,
        selectedModel,
      };
      
      state.conversations[conversationId] = newConversation;
      state.currentConversationId = conversationId;
      
      // Reset current state
      state.messages = [];
      state.totalTokens = 0;
      state.selectedModel = selectedModel;
      state.lastActivity = now;
      state.error = null;
      state.isLoading = false;
      state.isTyping = false;
      state.activeAbortId = null;
    },
    switchConversation: (state, action: PayloadAction<string>) => {
      const conversationId = action.payload;
      const conversation = state.conversations[conversationId];
      
      if (!conversation) return;
      
      // Save current conversation state first
      if (state.currentConversationId) {
        state.conversations[state.currentConversationId] = {
          ...state.conversations[state.currentConversationId],
          messages: state.messages,
          lastActivity: state.lastActivity || new Date().toISOString(),
          totalTokens: state.totalTokens,
          selectedModel: state.selectedModel,
        };
      }
      
      // Switch to new conversation
      state.currentConversationId = conversationId;
      state.messages = conversation.messages;
      state.totalTokens = conversation.totalTokens;
      state.selectedModel = conversation.selectedModel;
      state.lastActivity = conversation.lastActivity;
      
      // Reset transient state
      state.error = null;
      state.isLoading = false;
      state.isTyping = false;
      state.activeAbortId = null;
    },
    loadConversations: (state, action: PayloadAction<Record<string, Conversation>>) => {
      state.conversations = action.payload;
      
      // If no current conversation and we have conversations, set the most recent one
      if (!state.currentConversationId && Object.keys(state.conversations).length > 0) {
        const sortedConversations = Object.values(state.conversations)
          .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
        
        if (sortedConversations.length > 0) {
          const mostRecent = sortedConversations[0];
          state.currentConversationId = mostRecent.id;
          state.messages = mostRecent.messages;
          state.totalTokens = mostRecent.totalTokens;
          state.selectedModel = mostRecent.selectedModel;
          state.lastActivity = mostRecent.lastActivity;
        }
      }
    },
    deleteConversation: (state, action: PayloadAction<string>) => {
      const conversationId = action.payload;
      delete state.conversations[conversationId];
      
      // If we deleted the current conversation, switch to another or create new
      if (state.currentConversationId === conversationId) {
        const remainingConversations = Object.values(state.conversations);
        if (remainingConversations.length > 0) {
          const mostRecent = remainingConversations
            .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime())[0];
          state.currentConversationId = mostRecent.id;
          state.messages = mostRecent.messages;
          state.totalTokens = mostRecent.totalTokens;
          state.selectedModel = mostRecent.selectedModel;
          state.lastActivity = mostRecent.lastActivity;
        } else {
          // No conversations left, reset to empty state
          state.currentConversationId = null;
          state.messages = [];
          state.totalTokens = 0;
          state.lastActivity = null;
        }
      }
    },
    // System message management
    insertSystemMessage: (state, action: PayloadAction<{ content: string; replaceExisting?: boolean }>) => {
      const { content, replaceExisting = false } = action.payload;
      const systemMessageId = `system-${Date.now()}`;
      
      if (replaceExisting) {
        // Remove existing system messages
        state.messages = state.messages.filter(msg => msg.kind !== 'system');
      }
      
      // Insert system message at the beginning
      const systemMessage: Message = {
        id: systemMessageId,
        text: content,
        isUser: false,
        timestamp: new Date().toISOString(),
        kind: 'system',
        status: 'sent'
      };
      
      state.messages = [systemMessage, ...state.messages];
      
      // Sync to current conversation
      if (state.currentConversationId) {
        const conversation = state.conversations[state.currentConversationId];
        if (conversation) {
          state.conversations[state.currentConversationId] = {
            ...conversation,
            messages: state.messages,
            lastActivity: new Date().toISOString(),
          };
        }
      }
    },
    
    // Legacy action for backwards compatibility - now creates a new conversation
    newConversation: (state) => {
      const now = new Date().toISOString();
      const conversationId = Date.now().toString();
      
      // Save current conversation if it exists and has messages
      if (state.currentConversationId && state.messages.length > 0) {
        state.conversations[state.currentConversationId] = {
          ...state.conversations[state.currentConversationId],
          messages: state.messages,
          lastActivity: state.lastActivity || now,
          totalTokens: state.totalTokens,
          selectedModel: state.selectedModel,
        };
      }
      
      // Create new conversation
      const newConversation: Conversation = {
        id: conversationId,
        title: new Date().toLocaleString(),
        messages: [],
        createdAt: now,
        lastActivity: now,
        totalTokens: 0,
        selectedModel: state.selectedModel,
      };
      
      state.conversations[conversationId] = newConversation;
      state.currentConversationId = conversationId;
      state.messages = [];
      state.totalTokens = 0;
      state.lastActivity = now;
    },
  },
});

export const { 
  addMessage, 
  appendToMessageText,
  pushRawChunk,
  updateMessageStatus,
  updateMessageMetrics,
  setLoading, 
  setError, 
  clearMessages,
  setSelectedModel,
  setIsTyping,
  setActiveAbortId,
  pushLog,
  clearLogs,
  cancelResponse,
  newConversation,
  createConversation,
  switchConversation,
  loadConversations,
  deleteConversation,
  setMessageError,
  setMessageErrorDetails,
  insertSystemMessage,
  devSetMessages,
  devUpdateMessage,
  devInsertMessageAt,
  devRemoveMessage
} = chatSlice.actions;

export default chatSlice.reducer;
