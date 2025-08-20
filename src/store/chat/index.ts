// Main chat slice combining all modular pieces

import { createSlice } from '@reduxjs/toolkit';
import { initialChatState } from './state';
import { messageActions, conversationActions, stateActions, devActions } from './actions';

export const chatSlice = createSlice({
  name: 'chat',
  initialState: initialChatState,
  reducers: {
    ...messageActions,
    ...conversationActions,
    ...stateActions,
    ...devActions,
  },
});

export const { 
  addMessage, 
  appendToMessageText,
  pushRawChunk,
  updateMessageStatus,
  updateMessageMetrics,
  setMessageToolCalls,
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
  renameConversation,
  attachAeonToConversation,
  markConversationAeonModified,
  setMessageError,
  setMessageErrorDetails,
  insertSystemMessage,
  devSetMessages,
  devUpdateMessage,
  devInsertMessageAt,
  devRemoveMessage
} = chatSlice.actions;


// Re-export types for convenience
export type { Message, Conversation, ChatState } from './types';
