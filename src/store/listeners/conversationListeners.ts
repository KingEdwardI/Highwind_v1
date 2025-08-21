// Conversation management listeners

import { createConversation, newConversation, insertSystemMessage } from '../chatSlice';
import { getCurrentSystemPrompt } from '../../lib/systemPrompt';
import type { RootState } from '../index';

// Handle system message injection for new conversations
export const createConversationListener = {
  actionCreator: createConversation,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const currentConversationId = state.chat.currentConversationId;
    
    // Get the tool prompt for the new conversation
    const toolPrompt = getCurrentSystemPrompt(state, currentConversationId);
    
    if (toolPrompt?.trim()) {
      // Insert tool prompt as the first message in the new conversation
      listenerApi.dispatch(insertSystemMessage({
        content: toolPrompt,
        replaceExisting: false,
      }));
    }
  }
};

export const newConversationListener = {
  actionCreator: newConversation,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const currentConversationId = state.chat.currentConversationId;
    
    // Get the tool prompt for the new conversation
    const toolPrompt = getCurrentSystemPrompt(state, currentConversationId);
    
    if (toolPrompt?.trim()) {
      // Insert tool prompt as the first message in the new conversation
      listenerApi.dispatch(insertSystemMessage({
        content: toolPrompt,
        replaceExisting: false,
      }));
    }
  }
};
