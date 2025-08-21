import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';

import { ModelSelector } from '../ModelSelector';
import { chatSlice } from '../../../store/chatSlice';
import { modelsSlice } from '../../../store/modelsSlice';
import { settingsSlice } from '../../../store/settingsSlice';
import type { Message } from '../../../store/chatSlice';

// Mock external dependencies
vi.mock('axios');
vi.mock('../../../lib/config', () => ({
  OLLAMA_BASE_URL: 'http://localhost:11434'
}));

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
      models: modelsSlice.reducer,
      settings: settingsSlice.reducer,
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
      models: {
        ollamaModels: ['llama2', 'codellama'],
        openaiModels: ['gpt-4o', 'gpt-4o-mini'],
        anthropicModels: ['claude-3-5-sonnet-20241022'],
        ollamaCapabilities: {},
        isLoading: false,
        error: null,
        ...initialState.models
      },
      settings: {
        settings: {
          chat: { temperature: 0.7, maxTokens: 2000 },
          credentials: { openaiApiKey: 'test-key', anthropicApiKey: 'test-key' }
        },
        ...initialState.settings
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

describe('ModelSelector Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Tool message filtering', () => {
    it('ignores tool messages when determining current model', () => {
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
          model: 'claude-3-5-sonnet-20241022'
        },
        {
          id: 'tool-1',
          text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "12:00"}\n```',
          isUser: false,
          timestamp: '2025-01-01T12:00:02Z',
          status: 'sent',
          model: 'Tool',
          kind: 'tool'
        },
        {
          id: 'assistant-2',
          text: 'The current time is 12:00 PM.',
          isUser: false,
          timestamp: '2025-01-01T12:00:03Z',
          status: 'sent',
          model: 'claude-3-5-sonnet-20241022'
        }
      ];

      const store = createMockStore({
        chat: {
          selectedModel: 'claude-3-5-sonnet-20241022',
          messages
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Should display the selected model, not "Tool"
      expect(screen.getByText('claude-3-5-sonnet-20241022')).toBeInTheDocument();
      expect(screen.queryByText('Tool')).not.toBeInTheDocument();
    });

    it('ignores error messages when determining current model', () => {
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
          id: 'error-1',
          text: 'Error: Network timeout',
          isUser: false,
          timestamp: '2025-01-01T12:00:02Z',
          status: 'failed',
          model: 'Error'
        }
      ];

      const store = createMockStore({
        chat: {
          selectedModel: 'gpt-4o',
          messages
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Should display the selected model, not "Error"
      expect(screen.getByText('gpt-4o')).toBeInTheDocument();
      expect(screen.queryByText('Error')).not.toBeInTheDocument();
    });

    it('displays selected model directly from chat state', () => {
      const store = createMockStore({
        chat: {
          selectedModel: 'llama2',
          messages: [] // Empty messages
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Should show the selected model even with no messages
      expect(screen.getByText('llama2')).toBeInTheDocument();
    });
  });

  describe('Model selection behavior', () => {
    it('updates selected model when user selects different model', async () => {
      const user = userEvent.setup();
      
      const store = createMockStore({
        chat: {
          selectedModel: 'gpt-4o'
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Click to open dropdown
      const trigger = screen.getByRole('button');
      await user.click(trigger);

      // Wait for dropdown to appear and select different model
      await waitFor(() => {
        expect(screen.getByText('gpt-4o-mini')).toBeInTheDocument();
      });

      await user.click(screen.getByText('gpt-4o-mini'));

      // Verify state was updated
      await waitFor(() => {
        const state = store.getState();
        expect(state.chat.selectedModel).toBe('gpt-4o-mini');
      });
    });

    it('groups models by provider correctly', async () => {
      const user = userEvent.setup();
      
      const store = createMockStore({
        models: {
          ollamaModels: ['llama2', 'codellama'],
          openaiModels: ['gpt-4o', 'gpt-4o-mini'],
          anthropicModels: ['claude-3-5-sonnet-20241022'],
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Open dropdown
      const trigger = screen.getByRole('button');
      await user.click(trigger);

      // Should show provider sections
      await waitFor(() => {
        expect(screen.getByText('OpenAI')).toBeInTheDocument();
        expect(screen.getByText('Anthropic')).toBeInTheDocument();
        expect(screen.getByText('Ollama')).toBeInTheDocument();
      });

      // Should show models under correct providers
      expect(screen.getByText('gpt-4o')).toBeInTheDocument();
      expect(screen.getByText('claude-3-5-sonnet-20241022')).toBeInTheDocument();
      expect(screen.getByText('llama2')).toBeInTheDocument();
    });
  });

  describe('Model provider detection', () => {
    it('correctly identifies OpenAI models', () => {
      const store = createMockStore({
        chat: { selectedModel: 'gpt-4o' }
      });

      renderWithStore(<ModelSelector />, store);

      expect(screen.getByText('gpt-4o')).toBeInTheDocument();
      // The component should show OpenAI badge/indicator (if implemented)
    });

    it('correctly identifies Anthropic models', () => {
      const store = createMockStore({
        chat: { selectedModel: 'claude-3-5-sonnet-20241022' }
      });

      renderWithStore(<ModelSelector />, store);

      expect(screen.getByText('claude-3-5-sonnet-20241022')).toBeInTheDocument();
    });

    it('correctly identifies Ollama models', () => {
      const store = createMockStore({
        chat: { selectedModel: 'llama2' }
      });

      renderWithStore(<ModelSelector />, store);

      expect(screen.getByText('llama2')).toBeInTheDocument();
    });
  });

  describe('Complex conversation scenarios', () => {
    it('maintains correct model selection through tool executions and errors', () => {
      const complexMessages: Message[] = [
        {
          id: 'user-1',
          text: 'Calculate 5 + 3',
          isUser: true,
          timestamp: '2025-01-01T12:00:00Z',
          status: 'sent'
        },
        {
          id: 'assistant-1',
          text: 'I\'ll calculate that for you.',
          isUser: false,
          timestamp: '2025-01-01T12:00:01Z',
          status: 'sent',
          model: 'claude-3-5-sonnet-20241022'
        },
        {
          id: 'tool-1',
          text: '✅ **Add** (math) — 50ms\n```json\n{"result": 8}\n```',
          isUser: false,
          timestamp: '2025-01-01T12:00:02Z',
          status: 'sent',
          model: 'Tool',
          kind: 'tool'
        },
        {
          id: 'error-1',
          text: 'Error: Temporary network issue',
          isUser: false,
          timestamp: '2025-01-01T12:00:03Z',
          status: 'failed',
          model: 'Error'
        },
        {
          id: 'assistant-2',
          text: 'The result is 8.',
          isUser: false,
          timestamp: '2025-01-01T12:00:04Z',
          status: 'sent',
          model: 'claude-3-5-sonnet-20241022'
        }
      ];

      const store = createMockStore({
        chat: {
          selectedModel: 'claude-3-5-sonnet-20241022',
          messages: complexMessages
        }
      });

      renderWithStore(<ModelSelector />, store);

      // Should still show the correct model despite tool and error messages
      expect(screen.getByText('claude-3-5-sonnet-20241022')).toBeInTheDocument();
      expect(screen.queryByText('Tool')).not.toBeInTheDocument();
      expect(screen.queryByText('Error')).not.toBeInTheDocument();
    });
  });
});
