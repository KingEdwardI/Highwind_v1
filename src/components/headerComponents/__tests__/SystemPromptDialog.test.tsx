import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';
import { SystemPromptDialog } from '../SystemPromptDialog';
import { chatSlice } from '../../../store/chatSlice';
import { toolSlice } from '../../../store/toolSlice';
import type { RootState } from '../../../store';

// Mock the systemPrompt utility
vi.mock('../../../lib/systemPrompt', () => ({
  getCurrentSystemPrompt: vi.fn(() => 'You are a helpful assistant with access to tools.'),
}));

const createMockStore = (initialState?: Partial<RootState>) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
      tools: toolSlice.reducer,
    },
    preloadedState: {
      chat: {
        conversations: {},
        currentConversationId: 'test-conversation',
        messages: [],
        selectedModel: 'llama2',
        isLoading: false,
        error: null,
        isTyping: false,
        totalTokens: 0,
        lastActivity: null,
        activeAbortId: null,
        logs: [],
        ...initialState?.chat,
      },
      tools: {
        tools: {},
        isLoading: false,
        error: null,
        ...initialState?.tools,
      },
    },
  });
};

const renderWithStore = (component: React.ReactElement, store: ReturnType<typeof createMockStore>) => {
  return render(
    <Provider store={store}>
      <Theme>
        {component}
      </Theme>
    </Provider>
  );
};

describe('SystemPromptDialog', () => {
  let mockStore: ReturnType<typeof createMockStore>;
  const mockOnOpenChange = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    mockStore = createMockStore();
  });

  it('renders when open', () => {
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('System Prompt')).toBeInTheDocument();
    expect(screen.getByText(/Inject a system message/)).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    renderWithStore(
      <SystemPromptDialog isOpen={false} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('allows user to enter system prompt text', async () => {
    const user = userEvent.setup();
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, 'You are a coding assistant');
    
    expect(textarea).toHaveValue('You are a coding assistant');
  });

  it('calls onOpenChange when dialog is closed via close button', async () => {
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);
    
    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('dispatches insertSystemMessage when inject button is clicked', async () => {
    const user = userEvent.setup();
    const mockDispatch = vi.fn();
    vi.spyOn(mockStore, 'dispatch').mockImplementation(mockDispatch);
    
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, 'You are a helpful assistant');
    
    const injectButton = screen.getByRole('button', { name: /inject/i });
    fireEvent.click(injectButton);
    
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'chat/insertSystemMessage',
        payload: {
          content: 'You are a helpful assistant',
          replaceExisting: true
        }
      })
    );
  });

  it('closes dialog after injecting system prompt', async () => {
    const user = userEvent.setup();
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, 'Test prompt');
    
    const injectButton = screen.getByRole('button', { name: /inject/i });
    fireEvent.click(injectButton);
    
    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('clears input after injecting system prompt', async () => {
    const user = userEvent.setup();
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, 'Test prompt');
    
    const injectButton = screen.getByRole('button', { name: /inject/i });
    fireEvent.click(injectButton);
    
    expect(textarea).toHaveValue('');
  });

  it('does not inject empty or whitespace-only prompts', async () => {
    const user = userEvent.setup();
    const mockDispatch = vi.fn();
    vi.spyOn(mockStore, 'dispatch').mockImplementation(mockDispatch);
    
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, '   '); // Only whitespace
    
    const injectButton = screen.getByRole('button', { name: /inject/i });
    fireEvent.click(injectButton);
    
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockOnOpenChange).not.toHaveBeenCalled();
  });

  it('generates tool prompt when generate button is clicked', async () => {
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const generateButton = screen.getByRole('button', { name: /generate/i });
    fireEvent.click(generateButton);
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    expect(textarea).toHaveValue('You are a helpful assistant with access to tools.');
  });

  it('handles keyboard shortcuts correctly', async () => {
    const user = userEvent.setup();
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, 'Test prompt');
    
    // Test Ctrl+Enter shortcut
    await user.keyboard('{Control>}{Enter}{/Control}');
    
    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it('trims whitespace from system prompt input', async () => {
    const user = userEvent.setup();
    const mockDispatch = vi.fn();
    vi.spyOn(mockStore, 'dispatch').mockImplementation(mockDispatch);
    
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    const textarea = screen.getByPlaceholderText('Enter system instructions...');
    await user.type(textarea, '  You are a helpful assistant  ');
    
    const injectButton = screen.getByRole('button', { name: /inject/i });
    fireEvent.click(injectButton);
    
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          content: 'You are a helpful assistant'
        })
      })
    );
  });

  it('shows appropriate icons on buttons', () => {
    renderWithStore(
      <SystemPromptDialog isOpen={true} onOpenChange={mockOnOpenChange} />,
      mockStore
    );
    
    // Check for icons (they should be rendered by lucide-react)
    expect(screen.getByRole('button', { name: /inject/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate/i })).toBeInTheDocument();
  });
});
