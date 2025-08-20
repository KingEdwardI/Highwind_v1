// Re-export everything from the modular chat structure
export { 
  chatSlice,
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
} from './chat';

// no default export; use named exports
export type { Message, Conversation, ChatState } from './chat';
