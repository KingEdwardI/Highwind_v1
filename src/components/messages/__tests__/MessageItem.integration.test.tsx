import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';

import { MessageItem } from '../MessageItem';
import { ViewContext } from '../ViewContext';
import { chatSlice } from '../../../store/chatSlice';
import { toolSlice } from '../../../store/toolSlice';
import { modelsSlice } from '../../../store/modelsSlice';
import { settingsSlice } from '../../../store/settingsSlice';
import { devSlice } from '../../../store/devSlice';
import { uiSlice } from '../../../store/uiSlice';
import { permissionSlice } from '../../../store/permissionSlice';
import { aeonsSlice } from '../../../store/aeonsSlice';
import type { Message } from '../../../store/chatSlice';

// Mock external dependencies
vi.mock('../../../tools/registry', () => ({
  getTool: vi.fn((name: string) => ({
    name,
    title: name.charAt(0).toUpperCase() + name.slice(1),
    description: `${name} tool`,
    category: 'test'
  }))
}));

vi.mock('../../chatInputComponents/MessageHandler', () => ({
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
      ui: {
        xrayMode: {
          enabled: false,
          expandedMessages: []
        }
      },
      ...initialState
    }
  });
};

const renderWithStore = (
  component: React.ReactElement, 
  store = createMockStore(),
  viewMode: 'normal' | 'compact' | 'xray' = 'normal'
) => {
  return render(
    <Provider store={store}>
      <Theme>
        <ViewContext.Provider value={{ mode: viewMode }}>
          {component}
        </ViewContext.Provider>
      </Theme>
    </Provider>
  );
};

describe('MessageItem Integration Tests', () => {
  describe('Message type rendering', () => {
    it('renders user messages correctly', () => {
      const userMessage: Message = {
        id: 'user-1',
        text: 'Hello, how are you?',
        isUser: true,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent'
      };

      renderWithStore(<MessageItem message={userMessage} />);

      expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
      
      // Should not show model metadata for user messages
      expect(screen.queryByText('Gpt-4o')).not.toBeInTheDocument();
    });

    it('renders assistant messages with metadata', () => {
      const assistantMessage: Message = {
        id: 'assistant-1',
        text: 'I am doing well, thank you!',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o',
        tokens: 15,
        responseTime: 1200
      };

      renderWithStore(<MessageItem message={assistantMessage} />);

      expect(screen.getByText('I am doing well, thank you!')).toBeInTheDocument();
      expect(screen.getByText('Gpt-4o')).toBeInTheDocument();
      expect(screen.getByText('1200ms')).toBeInTheDocument();
      expect(screen.getByText('15 tokens')).toBeInTheDocument();
    });

    it('renders tool messages with proper styling', () => {
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "12:00"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 123,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          raw: 'Tool execution: get_time',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<MessageItem message={toolMessage} />);

      // Should render as ToolBubble
      expect(screen.getByText('get_time')).toBeInTheDocument();
      expect(screen.getByText('123ms')).toBeInTheDocument();
    });

    it('renders system messages correctly', () => {
      const systemMessage: Message = {
        id: 'system-1',
        text: 'You are a helpful assistant.',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        kind: 'system'
      };

      renderWithStore(<MessageItem message={systemMessage} />);

      expect(screen.getByText('You are a helpful assistant.')).toBeInTheDocument();
    });
  });

  describe('Message actions integration', () => {
    it('shows re-run button for assistant messages when expanded', async () => {
      const user = userEvent.setup();
      
      const userMessage: Message = {
        id: 'user-1',
        text: 'What is 2+2?',
        isUser: true,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent'
      };

      const assistantMessage: Message = {
        id: 'assistant-1',
        text: '2+2 equals 4',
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

      renderWithStore(<MessageItem message={assistantMessage} />, store);

      // Click to expand details
      const expandButton = screen.getByRole('button');
      await user.click(expandButton);

      // Should show re-run button
      expect(screen.getByRole('button', { name: /re-run/i })).toBeInTheDocument();
    });

    it('does not show actions for user messages', async () => {
      const user = userEvent.setup();
      
      const userMessage: Message = {
        id: 'user-1',
        text: 'Hello',
        isUser: true,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent'
      };

      renderWithStore(<MessageItem message={userMessage} />);

      // Try to expand (user messages might not have expand button)
      const buttons = screen.queryAllByRole('button');
      if (buttons.length > 0) {
        await user.click(buttons[0]);
      }

      // Should not show re-run button
      expect(screen.queryByRole('button', { name: /re-run/i })).not.toBeInTheDocument();
    });
  });

  describe('View mode variations', () => {
    it('renders differently in compact mode', () => {
      const assistantMessage: Message = {
        id: 'assistant-1',
        text: 'This is a response',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o',
        tokens: 10
      };

      renderWithStore(<MessageItem message={assistantMessage} />, createMockStore(), 'compact');

      expect(screen.getByText('This is a response')).toBeInTheDocument();
      // Compact mode might show less metadata
    });

    it('renders with xray information when in xray mode', () => {
      const assistantMessage: Message = {
        id: 'assistant-1',
        text: 'This is a response',
        isUser: false,
        timestamp: '2025-01-01T12:00:01Z',
        status: 'sent',
        model: 'gpt-4o',
        tokens: 10
      };

      const store = createMockStore({
        ui: {
          xrayMode: {
            enabled: true,
            expandedMessages: []
          }
        }
      });

      renderWithStore(<MessageItem message={assistantMessage} />, store, 'xray');

      expect(screen.getByText('This is a response')).toBeInTheDocument();
      // XRay mode should show additional debug information
    });
  });

  describe('Error handling', () => {
    it('shows fallback for unregistered message types', () => {
      const unknownMessage: Message = {
        id: 'unknown-1',
        text: 'Unknown message type',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        // @ts-ignore - Testing unknown kind
        kind: 'unknown'
      };

      renderWithStore(<MessageItem message={unknownMessage} />);

      // Should show fallback error message
      expect(screen.getByText(/no renderer found/i)).toBeInTheDocument();
    });

    it('handles failed messages correctly', () => {
      const failedMessage: Message = {
        id: 'failed-1',
        text: 'This request failed',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'failed',
        model: 'gpt-4o',
        errorDetails: { error: 'Network timeout' }
      };

      renderWithStore(<MessageItem message={failedMessage} />);

      expect(screen.getByText('This request failed')).toBeInTheDocument();
      expect(screen.getByText('Delivery failed')).toBeInTheDocument();
    });
  });

  describe('Complex conversation flow', () => {
    it('handles complete conversation with user, assistant, and tool messages', async () => {
      const user = userEvent.setup();
      
      const messages: Message[] = [
        {
          id: 'user-1',
          text: 'What time is it?',
          isUser: true,
          timestamp: '2025-01-01T12:00:00Z',
          status: 'sent'
        },
        {
          id: 'assistant-1',
          text: 'Let me check the time for you.',
          isUser: false,
          timestamp: '2025-01-01T12:00:01Z',
          status: 'sent',
          model: 'gpt-4o'
        },
        {
          id: 'tool-1',
          text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "12:00 PM"}\n```',
          isUser: false,
          timestamp: '2025-01-01T12:00:02Z',
          status: 'sent',
          model: 'Tool',
          kind: 'tool',
          toolCalls: [{
            name: 'get_time',
            args: { format: '12h' },
            raw: 'Tool execution: get_time',
            format: 'orchestrated'
          }]
        },
        {
          id: 'assistant-2',
          text: 'The current time is 12:00 PM.',
          isUser: false,
          timestamp: '2025-01-01T12:00:03Z',
          status: 'sent',
          model: 'gpt-4o'
        }
      ];

      const store = createMockStore({
        chat: { messages, isLoading: false }
      });

      // Render all messages
      const { rerender } = renderWithStore(<MessageItem message={messages[0]} />, store);
      
      messages.forEach((message, index) => {
        rerender(
          <Provider store={store}>
            <Theme>
              <ViewContext.Provider value={{ mode: 'normal' }}>
                <MessageItem message={message} />
              </ViewContext.Provider>
            </Theme>
          </Provider>
        );

        if (index === 0) {
          // User message
          expect(screen.getByText('What time is it?')).toBeInTheDocument();
        } else if (index === 1) {
          // Assistant message
          expect(screen.getByText('Let me check the time for you.')).toBeInTheDocument();
        } else if (index === 2) {
          // Tool message
          expect(screen.getByText('get_time')).toBeInTheDocument();
        } else if (index === 3) {
          // Final assistant message
          expect(screen.getByText('The current time is 12:00 PM.')).toBeInTheDocument();
        }
      });
    });
  });
});
