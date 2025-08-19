// Initial state and default values for chat state

import type { ChatState } from './types';

export const initialChatState: ChatState = {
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
