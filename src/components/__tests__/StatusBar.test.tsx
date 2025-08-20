import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusBar } from '../StatusBar';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { chatSlice } from '../../store/chatSlice';

// Mock the SettingsModal component
vi.mock('../SettingsModal', () => ({
  SettingsModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => (
    isOpen ? <div data-testid="settings-modal">Settings Modal</div> : null
  ),
}));

// Create a mock store for testing
const createMockStore = (initialState: any) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
    },
    preloadedState: initialState,
  });
};

const renderWithProvider = (component: React.ReactElement, initialState: any) => {
  const store = createMockStore(initialState);
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

describe('StatusBar', () => {
  const user = userEvent.setup();

  const mockInitialState = {
    chat: {
      totalTokens: 0,
      messages: [],
    },
  };

  describe('rendering', () => {
    it('renders status bar with all metrics', () => {
      renderWithProvider(<StatusBar />, mockInitialState);

      // Check that all status metrics are rendered
      expect(screen.getByText('connected')).toBeInTheDocument();
      expect(screen.getByText('requests')).toBeInTheDocument();
      expect(screen.getByText('0ms')).toBeInTheDocument(); // latency
      expect(screen.getByText('tok/s')).toBeInTheDocument();
      expect(screen.getByText('tokens')).toBeInTheDocument();
    });

    it('renders settings button', () => {
      renderWithProvider(<StatusBar />, mockInitialState);
      
      expect(screen.getByRole('button')).toBeInTheDocument();
      expect(screen.queryByTestId('settings-modal')).not.toBeInTheDocument();
    });

    it('shows settings modal when settings button is clicked', async () => {
      renderWithProvider(<StatusBar />, mockInitialState);
      
      const settingsButton = screen.getByRole('button');
      await user.click(settingsButton);
      
      expect(screen.getByTestId('settings-modal')).toBeInTheDocument();
    });
  });

  describe('calculations', () => {
    it('calculates throughput from recent assistant messages', () => {
      const stateWithMessages = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: true, tokens: 50 },
            { isUser: false, tokens: 100, responseTime: 2000 }, // 50 tok/s
            { isUser: true, tokens: 30 },
            { isUser: false, tokens: 200, responseTime: 1000 }, // 200 tok/s
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithMessages);

      // Throughput calculation: total tokens / total time
      // (100 + 200) tokens / (2 + 1) seconds = 300 / 3 = 100 tok/s
      expect(screen.getByText('100')).toBeInTheDocument();
    });

    it('calculates average latency from recent messages', () => {
      const stateWithMessages = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: true },
            { isUser: false, responseTime: 1000 },
            { isUser: true },
            { isUser: false, responseTime: 2000 },
            { isUser: false, responseTime: 3000 },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithMessages);

      // Average latency: (1000 + 2000 + 3000) / 3 = 2000ms
      expect(screen.getByText('2000ms')).toBeInTheDocument();
    });

    it('counts total requests (user messages)', () => {
      const stateWithMessages = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: true },
            { isUser: false },
            { isUser: true },
            { isUser: false },
            { isUser: true },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithMessages);

      // 3 user messages = 3 requests
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('handles empty message list', () => {
      const emptyState = {
        chat: {
          totalTokens: 0,
          messages: [],
        },
      };

      renderWithProvider(<StatusBar />, emptyState);

      // Use more specific queries to avoid multiple element matches
      expect(screen.getByText('0ms')).toBeInTheDocument(); // latency
      expect(screen.getByText('requests')).toBeInTheDocument(); // requests section
      expect(screen.getByText('tok/s')).toBeInTheDocument(); // throughput section
    });

    it('handles messages without response time', () => {
      const stateWithIncompleteMessages = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: false, tokens: 100 }, // no responseTime
            { isUser: false, tokens: 200, responseTime: 1000 },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithIncompleteMessages);

      // Should handle missing responseTime gracefully
      expect(screen.getByText('200')).toBeInTheDocument(); // throughput from valid message
    });

    it('handles zero response time', () => {
      const stateWithZeroTime = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: false, tokens: 100, responseTime: 0 },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithZeroTime);

      // Should handle zero response time gracefully - check for tok/s section
      expect(screen.getByText('tok/s')).toBeInTheDocument(); // throughput section
    });
  });

  describe('status metrics', () => {
    it('displays database status', () => {
      renderWithProvider(<StatusBar />, mockInitialState);
      
      expect(screen.getByText('connected')).toBeInTheDocument();
    });

    it('displays total tokens', () => {
      const stateWithTokens = {
        chat: {
          totalTokens: 5000,
          messages: [],
        },
      };

      renderWithProvider(<StatusBar />, stateWithTokens);
      
      expect(screen.getByText('5000')).toBeInTheDocument();
    });

    it('displays throughput in tok/s', () => {
      const stateWithThroughput = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: false, tokens: 100, responseTime: 1000 }, // 100 tok/s
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithThroughput);
      
      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('tok/s')).toBeInTheDocument();
    });

    it('displays latency in milliseconds', () => {
      const stateWithLatency = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: false, responseTime: 1500 },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithLatency);
      
      expect(screen.getByText('1500ms')).toBeInTheDocument();
    });

    it('displays request count', () => {
      const stateWithRequests = {
        chat: {
          totalTokens: 1000,
          messages: [
            { isUser: true },
            { isUser: false },
            { isUser: true },
          ],
        },
      };

      renderWithProvider(<StatusBar />, stateWithRequests);
      
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('requests')).toBeInTheDocument();
    });
  });
});
