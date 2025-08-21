import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';

import { ToolBubble } from '../ToolBubble';
import { ViewContext } from '../ViewContext';
import { chatSlice } from '../../../store/chatSlice';
import { toolSlice } from '../../../store/toolSlice';
import type { Message } from '../../../store/chatSlice';

// Mock the tool registry
vi.mock('../../../tools/registry', () => ({
  getTool: vi.fn((name: string) => {
    const tools = {
      'get_time': {
        name: 'get_time',
        title: 'Get Time',
        description: 'Get the current time',
        category: 'system'
      },
      'add': {
        name: 'add',
        title: 'Add Numbers',
        description: 'Add two numbers together',
        category: 'math'
      }
    };
    return tools[name as keyof typeof tools];
  })
}));

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
      tools: toolSlice.reducer,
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
      ...initialState
    }
  });
};

const renderWithStore = (component: React.ReactElement, store = createMockStore()) => {
  return render(
    <Provider store={store}>
      <Theme>
        <ViewContext.Provider value={{ mode: 'normal' }}>
          {component}
        </ViewContext.Provider>
      </Theme>
    </Provider>
  );
};

describe('ToolBubble Integration Tests', () => {
  describe('MessageFactory format parsing', () => {
    it('parses successful tool execution from messageFactory format', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{\n  "iso": "2025-01-01T12:00:00Z",\n  "formatted": "January 1, 2025 at 12:00 PM"\n}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 123,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          raw: 'Tool execution: get_time (123ms)',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      // Check that tool name is displayed correctly
      expect(screen.getByText('get_time')).toBeInTheDocument();
      
      // Check that duration is shown
      expect(screen.getByText('123ms')).toBeInTheDocument();
      
      // Check that arguments preview is shown
      expect(screen.getByText('(locale)', { exact: false })).toBeInTheDocument();

      // Expand details to see full content
      await user.click(screen.getByRole('button'));

      // Should show parsed result in details
      expect(screen.getByText('"iso": "2025-01-01T12:00:00Z"', { exact: false })).toBeInTheDocument();
    });

    it('parses failed tool execution from messageFactory format', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-error-1',
        text: '❌ **Add Numbers Error** (math) — 45ms\nDivision by zero error',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'failed',
        model: 'Tool',
        kind: 'tool',
        responseTime: 45,
        errorDetails: { code: 'E_DIVZERO', details: 'Cannot divide by zero' },
        toolCalls: [{
          name: 'add',
          args: { a: 5, b: 0 },
          raw: 'Tool execution failed: add',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      // Check tool name and error indication
      expect(screen.getByText('add')).toBeInTheDocument();
      expect(screen.getByText('45ms')).toBeInTheDocument();
      expect(screen.getByText('Division by zero error')).toBeInTheDocument();

      // Check arguments are shown
      expect(screen.getByText('(a, b)', { exact: false })).toBeInTheDocument();
    });

    it('handles legacy format for backward compatibility', () => {
      const toolMessage: Message = {
        id: 'tool-legacy-1',
        text: 'Tool get_time → {"time": "12:00:00"}',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool'
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      expect(screen.getByText('get_time')).toBeInTheDocument();
      expect(screen.getByText('{"time": "12:00:00"}', { exact: false })).toBeInTheDocument();
    });
  });

  describe('Tool metadata integration', () => {
    it('displays tool information from registry', () => {
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "now"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        toolCalls: [{
          name: 'get_time',
          args: {},
          raw: 'Tool execution: get_time',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      // Tool registry information should be used
      expect(screen.getByText('get_time')).toBeInTheDocument();
      
      // Orange theme should be applied (tool color)
      const title = screen.getByText('get_time');
      expect(title.closest('[data-accent-color]')).toBeInTheDocument();
    });

    it('handles unknown tools gracefully', () => {
      const toolMessage: Message = {
        id: 'tool-unknown-1',
        text: '✅ **Unknown Tool** (unknown) — 100ms\n```json\n{"result": "ok"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        toolCalls: [{
          name: 'unknown_tool',
          args: {},
          raw: 'Tool execution: unknown_tool',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      expect(screen.getByText('unknown_tool')).toBeInTheDocument();
    });
  });

  describe('Badge styling', () => {
    it('uses orange color theme for all badges', () => {
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "now"}\n```',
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

      renderWithStore(<ToolBubble message={toolMessage} />);

      // All badges should have orange color
      const badges = screen.getAllByText(/assistant|123ms/);
      badges.forEach(badge => {
        const badgeElement = badge.closest('[data-accent-color="orange"]');
        expect(badgeElement).toBeInTheDocument();
      });
    });
  });

  describe('Complex argument handling', () => {
    it('displays complex nested arguments correctly', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-complex-1',
        text: '✅ **Complex Tool** (test) — 200ms\n```json\n{"success": true}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        toolCalls: [{
          name: 'complex_tool',
          args: {
            config: {
              timeout: 5000,
              retries: 3,
              options: ['verbose', 'debug']
            },
            data: [1, 2, 3, 4, 5]
          },
          raw: 'Tool execution: complex_tool',
          format: 'orchestrated'
        }]
      };

      renderWithStore(<ToolBubble message={toolMessage} />);

      // Should show argument keys in compact view
      expect(screen.getByText('(config, data)', { exact: false })).toBeInTheDocument();

      // Expand to see full arguments
      await user.click(screen.getByRole('button'));
      
      // Should show detailed arguments in expanded view
      expect(screen.getByText('timeout', { exact: false })).toBeInTheDocument();
      expect(screen.getByText('5000', { exact: false })).toBeInTheDocument();
    });
  });
});
