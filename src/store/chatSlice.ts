// Re-export everything from the modular chat structure
export { 
  chatSlice,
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

export { default } from './chat';
export type { Message, Conversation, ChatState } from './chat';
