// Main listener middleware setup and exports

import { createListenerMiddleware } from '@reduxjs/toolkit';
import { addMessage, updateMessageStatus, updateMessageMetrics, appendToMessageText, createConversation, switchConversation, deleteConversation, newConversation, insertSystemMessage, clearMessages, devSetMessages, devUpdateMessage, devInsertMessageAt, devRemoveMessage } from '../chatSlice';
import { addMessageListener, cancelResponseListener } from './messageListeners';
import { createConversationListener, newConversationListener } from './conversationListeners';
import { persistConversations, loadConversationsFromStorage } from './persistenceListeners';
import { startChatFromAeonListener, aeonsPersistenceListeners, markAeonModifiedListeners } from './aeonsListeners';

export const chatListenerMiddleware = createListenerMiddleware();

// Message-related listeners
chatListenerMiddleware.startListening(addMessageListener);
chatListenerMiddleware.startListening(cancelResponseListener);

// Conversation-related listeners  
chatListenerMiddleware.startListening(createConversationListener);
chatListenerMiddleware.startListening(newConversationListener);

// Persistence listeners - Listen for all conversation-related changes and persist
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

// Aeons-related listeners
chatListenerMiddleware.startListening(startChatFromAeonListener);
aeonsPersistenceListeners(chatListenerMiddleware);
markAeonModifiedListeners(chatListenerMiddleware);

// Load conversations from localStorage on app start
export const loadPersistedConversations = loadConversationsFromStorage;
