// Conversation management listeners

import { createConversation, newConversation, insertSystemMessage } from '../chatSlice';
import type { RootState } from '../index';

// Handle system message injection for new conversations
export const createConversationListener = {
  actionCreator: createConversation,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const settings = state.settings?.settings;
    
    // Inject system message after conversation creation if enabled in settings
    if (settings?.chat?.systemMessage?.enabled && settings?.chat?.systemMessage?.defaultPrompt) {
      listenerApi.dispatch(insertSystemMessage({ 
        content: settings.chat.systemMessage.defaultPrompt,
        replaceExisting: false
      }));
    }
  }
};

export const newConversationListener = {
  actionCreator: newConversation,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const settings = state.settings?.settings;
    
    // Inject system message after new conversation if enabled in settings
    if (settings?.chat?.systemMessage?.enabled && settings?.chat?.systemMessage?.defaultPrompt) {
      listenerApi.dispatch(insertSystemMessage({ 
        content: settings.chat.systemMessage.defaultPrompt,
        replaceExisting: false
      }));
    }
  }
};
