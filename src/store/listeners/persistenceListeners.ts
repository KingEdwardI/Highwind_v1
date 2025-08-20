// Conversation persistence logic and listeners

import type { Conversation, Message } from '../chat/types';
import type { RootState } from '../index';
import { sanitizeMessages, CONVERSATIONS_STORAGE_KEY } from './shared';
import { StorageService, STORAGE_KEYS } from '../../services/storage';

// Remove heavy/transient fields before persisting to localStorage
const sanitizeConversationsForStorage = (conversations: Record<string, Conversation>): Record<string, Conversation> => {
  const cleaned: Record<string, Conversation> = {};
  Object.entries(conversations).forEach(([id, conv]) => {
    cleaned[id] = {
      ...conv,
      messages: sanitizeMessages(conv.messages || [])
    } as Conversation;
  });
  return cleaned;
};

export const saveConversationsToStorage = (conversations: Record<string, Conversation>) => {
  const sanitized = sanitizeConversationsForStorage(conversations);
  StorageService.writeJSON(STORAGE_KEYS.conversations, sanitized);
};

const migrateOldMessages = (): Record<string, Conversation> => {
  try {
    const oldMessages = StorageService.driver.getItem('chat-messages');
    if (oldMessages) {
      const messages = JSON.parse(oldMessages);
      if (Array.isArray(messages) && messages.length > 0) {
        const now = new Date().toISOString();
        const conversationId = Date.now().toString();
        const conversation: Conversation = {
          id: conversationId,
          title: new Date().toISOString(),
          messages: sanitizeMessages(messages as unknown[]) as unknown as Message[],
          createdAt: now,
          lastActivity: now,
          totalTokens: messages.reduce((total: number, msg: unknown) => {
            const message = msg as Record<string, unknown>;
            return total + (typeof message.tokens === 'number' ? message.tokens : 0);
          }, 0),
          selectedModel: 'llama2',
        };
        
        // Remove old data and save new format
        StorageService.remove('chat-messages');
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

export const loadConversationsFromStorage = (): Record<string, Conversation> => {
  try {
    const stored = StorageService.driver.getItem(STORAGE_KEYS.conversations);
    if (stored) {
      const conversations = JSON.parse(stored);
      // Validate the structure and ensure all required fields exist
      const validatedConversations: Record<string, Conversation> = {};
      Object.entries(conversations).forEach(([id, conv]: [string, unknown]) => {
        const conversation = conv as Record<string, unknown>;
        if (conversation && typeof conversation === 'object' && conversation.id && conversation.messages && Array.isArray(conversation.messages)) {
          validatedConversations[id] = {
            id: conversation.id as string,
            title: (conversation.title as string) || new Date((conversation.createdAt as string) || Date.now()).toISOString(),
            messages: sanitizeMessages(conversation.messages as unknown[] || []) as unknown as Message[],
            createdAt: (conversation.createdAt as string) || new Date().toISOString(),
            lastActivity: (conversation.lastActivity as string) || (conversation.createdAt as string) || new Date().toISOString(),
            totalTokens: (conversation.totalTokens as number) || 0,
            selectedModel: (conversation.selectedModel as string) || 'llama2',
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

// Persist conversations to localStorage when conversations change
export const persistConversations = (_action: unknown, listenerApi: unknown) => {
  const state = (listenerApi as { getState: () => RootState }).getState();
  const conversations = state.chat.conversations;
  saveConversationsToStorage(conversations);
};
