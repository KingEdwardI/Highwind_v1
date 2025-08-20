// Chat action creators and reducers

import { PayloadAction } from '@reduxjs/toolkit';
import * as R from 'ramda';
import type { ChatState, Message, Conversation } from './types';
import type { DetectedToolCall } from '../../lib/toolCall';

// Helper function to sync current state to conversation
const syncToConversation = (state: ChatState) => {
  if (state.currentConversationId) {
    const conversation = state.conversations[state.currentConversationId];
    if (conversation) {
      state.conversations[state.currentConversationId] = {
        ...conversation,
        messages: state.messages,
        lastActivity: new Date().toISOString(),
        totalTokens: state.totalTokens,
        selectedModel: state.selectedModel,
      };
    }
  }
};

// Message-related actions
export const messageActions = {
  addMessage: (state: ChatState, action: PayloadAction<Message>) => {
    state.messages = R.append(action.payload, state.messages);
    state.lastActivity = new Date().toISOString();
    if (action.payload.tokens) {
      state.totalTokens += action.payload.tokens;
    }
    syncToConversation(state);
  },

  setMessageToolCalls: (state: ChatState, action: PayloadAction<{ id: string; toolCalls: DetectedToolCall[] }>) => {
    const { id, toolCalls } = action.payload;
    state.messages = state.messages.map((msg) =>
      msg.id === id ? { ...msg, toolCalls } : msg
    );
    syncToConversation(state);
  },

  appendToMessageText: (state: ChatState, action: PayloadAction<{ id: string; delta: string }>) => {
    const { id, delta } = action.payload;
    state.messages = state.messages.map((msg) => {
      if (msg.id !== id) return msg;
      if (msg.status !== 'sending') return msg; // lock message once not sending
      return { ...msg, text: (msg.text || '') + delta };
    });
    syncToConversation(state);
  },

  pushRawChunk: (state: ChatState, action: PayloadAction<{ id: string; chunk: unknown }>) => {
    const { id, chunk } = action.payload;
    state.messages = state.messages.map((msg) => {
      if (msg.id !== id) return msg;
      if (msg.status !== 'sending') return msg; // lock message once not sending
      return { ...msg, raw: [...(msg.raw || []), chunk] };
    });
    syncToConversation(state);
  },

  updateMessageStatus: (state: ChatState, action: PayloadAction<{ id: string; status: Message['status'] }>) => {
    const { id, status } = action.payload;
    state.messages = R.map(
      (msg) => msg.id === id ? R.assoc('status', status, msg) : msg,
      state.messages
    );
    syncToConversation(state);
  },

  updateMessageMetrics: (state: ChatState, action: PayloadAction<{ id: string; tokens?: number; responseTime?: number; metrics?: Partial<NonNullable<ChatState['messages'][number]['metrics']>> }>) => {
    const { id, tokens, responseTime, metrics } = action.payload;
    state.messages = state.messages.map((msg) =>
      msg.id === id ? { ...msg, tokens, responseTime, metrics: { ...msg.metrics, ...metrics } } : msg
    );
    
    // Update total tokens if tokens were provided
    if (tokens) {
      state.totalTokens += tokens;
    }
    syncToConversation(state);
  },

  setMessageError: (state: ChatState, action: PayloadAction<{ id: string; message: string; details?: unknown }>) => {
    const { id, message, details } = action.payload;
    state.messages = state.messages.map((msg) =>
      msg.id === id
        ? {
            ...msg,
            text: `Error: ${message}`,
            status: 'failed' as const,
            model: 'Error',
            errorDetails: details,
          }
        : msg
    );
    syncToConversation(state);
  },

  setMessageErrorDetails: (state: ChatState, action: PayloadAction<{ id: string; details: unknown }>) => {
    const { id, details } = action.payload;
    state.messages = state.messages.map((msg) =>
      msg.id === id
        ? {
            ...msg,
            errorDetails: details,
          }
        : msg
    );
    syncToConversation(state);
  },

  clearMessages: (state: ChatState) => {
    state.messages = [];
    state.totalTokens = 0;
    state.lastActivity = null;
    syncToConversation(state);
  },

  insertSystemMessage: (state: ChatState, action: PayloadAction<{ content: string; replaceExisting?: boolean }>) => {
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
    syncToConversation(state);
  },
};

// Conversation-related actions
export const conversationActions = {
  createConversation: (state: ChatState, action: PayloadAction<{ model?: string } | undefined>) => {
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
      title: new Date().toISOString(), // keep ISO; UI can format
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

  switchConversation: (state: ChatState, action: PayloadAction<string>) => {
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

  loadConversations: (state: ChatState, action: PayloadAction<Record<string, Conversation>>) => {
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

  deleteConversation: (state: ChatState, action: PayloadAction<string>) => {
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

  renameConversation: (state: ChatState, action: PayloadAction<{ id: string; title: string }>) => {
    const { id, title } = action.payload;
    const conversation = state.conversations[id];
    if (conversation) {
      state.conversations[id] = {
        ...conversation,
        title: title.trim() || conversation.title, // fallback to original if empty
      };
    }
  },

  attachAeonToConversation: (state: ChatState, action: PayloadAction<{ conversationId: string; aeonId: string }>) => {
    const { conversationId, aeonId } = action.payload;
    const conversation = state.conversations[conversationId];
    if (conversation) {
      state.conversations[conversationId] = {
        ...conversation,
        aeonId,
        aeonModified: false,
      };
    }
  },

  markConversationAeonModified: (state: ChatState, action: PayloadAction<string>) => {
    const id = action.payload;
    const conversation = state.conversations[id];
    if (conversation) {
      state.conversations[id] = { ...conversation, aeonModified: true };
    }
  },

  newConversation: (state: ChatState) => {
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
      title: new Date().toISOString(),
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
};

// State management actions
export const stateActions = {
  setLoading: (state: ChatState, action: PayloadAction<boolean>) => {
    state.isLoading = action.payload;
  },

  setError: (state: ChatState, action: PayloadAction<string | null>) => {
    state.error = action.payload;
  },

  setSelectedModel: (state: ChatState, action: PayloadAction<string>) => {
    state.selectedModel = action.payload;
    syncToConversation(state);
  },

  setIsTyping: (state: ChatState, action: PayloadAction<boolean>) => {
    state.isTyping = action.payload;
  },

  setActiveAbortId: (state: ChatState, action: PayloadAction<string | null>) => {
    state.activeAbortId = action.payload;
  },

  pushLog: (state: ChatState, action: PayloadAction<string>) => {
    state.logs = [...state.logs, action.payload].slice(-500);
  },

  clearLogs: (state: ChatState) => {
    state.logs = [];
  },

  cancelResponse: (_state: ChatState) => {
    // No-op reducer; effect handled by listener. Keep state to reflect UI.
  },
};

// Dev/Inspector actions for debugging
export const devActions = {
  devSetMessages: (state: ChatState, action: PayloadAction<Message[]>) => {
    state.messages = action.payload;
    state.lastActivity = new Date().toISOString();
    syncToConversation(state);
  },

  devUpdateMessage: (state: ChatState, action: PayloadAction<{ id: string; changes: Partial<Message> }>) => {
    const { id, changes } = action.payload;
    state.messages = state.messages.map(m => m.id === id ? { ...m, ...changes } : m);
    state.lastActivity = new Date().toISOString();
    syncToConversation(state);
  },

  devInsertMessageAt: (state: ChatState, action: PayloadAction<{ index: number; message: Message }>) => {
    const { index, message } = action.payload;
    const messagesCopy = [...state.messages];
    messagesCopy.splice(Math.max(0, Math.min(index, messagesCopy.length)), 0, message);
    state.messages = messagesCopy;
    state.lastActivity = new Date().toISOString();
    syncToConversation(state);
  },

  devRemoveMessage: (state: ChatState, action: PayloadAction<string>) => {
    state.messages = state.messages.filter(m => m.id !== action.payload);
    state.lastActivity = new Date().toISOString();
    syncToConversation(state);
  },
};
