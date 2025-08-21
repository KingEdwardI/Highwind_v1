import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';

import { SectionActions } from '../SectionActions';
import { chatSlice } from '../../../../store/chatSlice';
import { toolSlice } from '../../../../store/toolSlice';
import { modelsSlice } from '../../../../store/modelsSlice';
import { settingsSlice } from '../../../../store/settingsSlice';
import { devSlice } from '../../../../store/devSlice';
import { uiSlice } from '../../../../store/uiSlice';
import { permissionSlice } from '../../../../store/permissionSlice';
import { aeonsSlice } from '../../../../store/aeonsSlice';
import type { Message } from '../../../../store/chatSlice';

// Mock the message handler
vi.mock('../../../chatInputComponents/MessageHandler', () => ({
  useMessageHandler: () => ({
    handleSendMessage: vi.fn()
  })
}));

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
      tools: toolSlice.reducer,
      models: modelsSlice.reducer,
      settings: settingsSlice.reducer,
      dev: devSlice.reducer,
      ui: uiSlice.reducer,
      permissions: permissionSlice.reducer,
      aeons: aeonsSlice.reducer,
    },
    preloadedState: {
      chat: {
        messages: [],
        selectedModel: 'gpt-4o',
        isLoading: false,
        conversations: {},
        currentConversationId: null,
        totalTokens: 0,
        lastActivity: null,
        error: null,
        isTyping: false,
        activeAbortId: null,
        logs: [],
        ...initialState.chat
      },
      settings: {
        settings: {
          chat: { temperature: 0.7, maxTokens: 2000, storeRawChunks: false },
          credentials: { openaiApiKey: '', anthropicApiKey: '' }
        }
      },
      ...initialState
    }
  });
};

const renderWithStore = (component: React.ReactElement, store = createMockStore()) => {
  return render(
    <Provider store={store}>
      <Theme>
        {component}
      </Theme>
    </Provider>
  );
};

describe('SectionActions Integration Tests', () => {
  let mockHandleSendMessage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Get the mocked function
    const { useMessageHandler } = require('../../../chatInputComponents/MessageHandler');
    mockHandleSendMessage = useMessageHandler().handleSendMessage;
    mockHandleSendMessage.mockClear();
  });

  describe('Re-run functionality', () => {
    it('finds and re-sends the last user message when re-run is clicked', async () => {
      const user = userEvent.setup();
      
      const userMessage: Message = {
        id: 'user-1',
        text: 'What time is it?',
        isUser: true,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent'
      };
      
      const assistantMessage: Message = {
        id: 'assistant-1', 
        text: 'The current time is 12:00 PM',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o'
      };

      const store = createMockStore({
        chat: {
          messages: [userMessage, assistantMessage],
          isLoading: false
        }
      });

      renderWithStore(<SectionActions message={assistantMessage} />, store);

      // Click the re-run button
      const rerunButton = screen.getByRole('button', { name: /re-run/i });
      await user.click(rerunButton);

      // Verify the user message was re-sent
      expect(mockHandleSendMessage).toHaveBeenCalledWith('What time is it?');
    });

    it('handles complex conversation with multiple user messages', async () => {
      const user = userEvent.setup();
      
      const messages: Message[] = [
        {
          id: 'user-1',
          text: 'Hello',
          isUser: true,
          timestamp: '2025-01-01T12:00:00Z',
          status: 'sent'
        },
        {
          id: 'assistant-1',
          text: 'Hi there!',
          isUser: false,
          timestamp: '2025-01-01T12:00:01Z',
          status: 'sent',
          model: 'gpt-4o'
        },
        {
          id: 'user-2', 
          text: 'What is 2+2?',
          isUser: true,
          timestamp: '2025-01-01T12:01:00Z',
          status: 'sent'
        },
        {
          id: 'assistant-2',
          text: '2+2 equals 4',
          isUser: false,
          timestamp: '2025-01-01T12:01:01Z',
          status: 'sent',
          model: 'gpt-4o'
        }
      ];

      const store = createMockStore({
        chat: {
          messages,
          isLoading: false
        }
      });

      // Re-run the second assistant message
      renderWithStore(<SectionActions message={messages[3]} />, store);

      const rerunButton = screen.getByRole('button', { name: /re-run/i });
      await user.click(rerunButton);

      // Should re-send the second user message
      expect(mockHandleSendMessage).toHaveBeenCalledWith('What is 2+2?');
    });

    it('disables re-run button when loading', () => {
      const assistantMessage: Message = {
        id: 'assistant-1',
        text: 'Response',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o'
      };

      const store = createMockStore({
        chat: {
          messages: [assistantMessage],
          isLoading: true
        }
      });

      renderWithStore(<SectionActions message={assistantMessage} />, store);

      const rerunButton = screen.getByRole('button', { name: /re-run/i });
      expect(rerunButton).toBeDisabled();
    });

    it('does not show actions for user messages', () => {
      const userMessage: Message = {
        id: 'user-1',
        text: 'Hello',
        isUser: true,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent'
      };

      const store = createMockStore({
        chat: { messages: [userMessage] }
      });

      renderWithStore(<SectionActions message={userMessage} />, store);

      expect(screen.queryByRole('button', { name: /re-run/i })).not.toBeInTheDocument();
    });

    it('does not show actions for tool messages', () => {
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **get_time** (system) — 123ms\n```json\n{"time": "12:00"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool'
      };

      const store = createMockStore({
        chat: { messages: [toolMessage] }
      });

      renderWithStore(<SectionActions message={toolMessage} />, store);

      expect(screen.queryByRole('button', { name: /re-run/i })).not.toBeInTheDocument();
    });
  });

  describe('Split Conversation functionality', () => {
    it('shows split convo button and crashes when clicked (as intended)', async () => {
      const user = userEvent.setup();
      
      const assistantMessage: Message = {
        id: 'assistant-1',
        text: 'Response',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o'
      };

      const store = createMockStore({
        chat: { messages: [assistantMessage] }
      });

      renderWithStore(<SectionActions message={assistantMessage} />, store);

      const splitButton = screen.getByRole('button', { name: /split convo/i });
      expect(splitButton).toBeInTheDocument();

      // Clicking should throw an error (as designed)
      expect(async () => {
        await user.click(splitButton);
      }).rejects.toThrow('Split Conversation functionality not implemented yet');
    });
  });
});
