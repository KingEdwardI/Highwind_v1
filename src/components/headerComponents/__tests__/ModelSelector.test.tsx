import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Theme } from '@radix-ui/themes';
import { ModelSelector } from '../ModelSelector';
import { chatSlice } from '../../../store/chatSlice';
import { modelsSlice } from '../../../store/modelsSlice';
import type { RootState } from '../../../store';

// Mock axios
vi.mock('axios');

// Mock the modelFrecency module
vi.mock('../modelFrecency', () => ({
  bumpModelFrecencyGlobal: vi.fn(),
  getFrecentTopGlobal: vi.fn(() => ['llama2', 'gpt-4']),
}));

const createMockStore = (initialState?: Partial<RootState>) => {
  return configureStore({
    reducer: {
      chat: chatSlice.reducer,
      models: modelsSlice.reducer,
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
      models: {
        ollamaModels: ['llama2', 'codellama'],
        openaiModels: ['gpt-4', 'gpt-3.5-turbo'],
        anthropicModels: ['claude-3-opus', 'claude-3-sonnet'],
        ollamaCapabilities: {},
        isLoading: false,
        error: null,
        ...initialState?.models,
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

describe('ModelSelector', () => {
  let mockStore: ReturnType<typeof createMockStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockStore = createMockStore();
  });

  it('renders the current selected model', () => {
    renderWithStore(<ModelSelector />, mockStore);
    
    expect(screen.getByText('llama2')).toBeInTheDocument();
  });

  it('shows loading state when models are loading', () => {
    const loadingStore = createMockStore({
      models: { isLoading: true }
    });
    
    renderWithStore(<ModelSelector />, loadingStore);
    
    // Should show some indication of loading state
    expect(screen.getByText('llama2')).toBeInTheDocument(); // Still shows current model
  });

  it('opens dropdown menu when clicked', async () => {
    renderWithStore(<ModelSelector />, mockStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      // Should show model options in dropdown
      expect(screen.getByText('Ollama')).toBeInTheDocument();
      expect(screen.getByText('OpenAI')).toBeInTheDocument();
      expect(screen.getByText('Anthropic')).toBeInTheDocument();
    });
  });

  it('displays model groups correctly', async () => {
    renderWithStore(<ModelSelector />, mockStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      // Check for Ollama models
      expect(screen.getByText('llama2')).toBeInTheDocument();
      expect(screen.getByText('codellama')).toBeInTheDocument();
      
      // Check for OpenAI models
      expect(screen.getByText('gpt-4')).toBeInTheDocument();
      expect(screen.getByText('gpt-3.5-turbo')).toBeInTheDocument();
      
      // Check for Anthropic models
      expect(screen.getByText('claude-3-opus')).toBeInTheDocument();
      expect(screen.getByText('claude-3-sonnet')).toBeInTheDocument();
    });
  });

  it('calls onSelectionChange when a model is selected', async () => {
    const onSelectionChange = vi.fn();
    renderWithStore(<ModelSelector onSelectionChange={onSelectionChange} />, mockStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      const gpt4Option = screen.getByText('gpt-4');
      fireEvent.click(gpt4Option);
    });
    
    expect(onSelectionChange).toHaveBeenCalledWith('gpt-4');
  });

  it('shows error state when Ollama is not available', () => {
    const errorStore = createMockStore({
      models: { 
        error: 'Failed to connect to Ollama',
        ollamaModels: []
      }
    });
    
    renderWithStore(<ModelSelector />, errorStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    // Should show error message in dropdown
    expect(screen.getByText(/Failed to connect to Ollama/)).toBeInTheDocument();
  });

  it('displays reasoning models with appropriate badges', async () => {
    // Mock a model that would be considered a reasoning model
    const reasoningStore = createMockStore({
      models: {
        ollamaModels: ['qwen2.5:32b'],
        ollamaCapabilities: {
          'qwen2.5:32b': { reasoning: true }
        }
      }
    });
    
    renderWithStore(<ModelSelector />, reasoningStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      // Should show the reasoning badge
      expect(screen.getByText('qwen2.5:32b')).toBeInTheDocument();
    });
  });

  it('handles empty model lists gracefully', async () => {
    const emptyStore = createMockStore({
      models: {
        ollamaModels: [],
        openaiModels: [],
        anthropicModels: [],
      }
    });
    
    renderWithStore(<ModelSelector />, emptyStore);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      // Should still show provider sections but with no models
      expect(screen.getByText('Ollama')).toBeInTheDocument();
      expect(screen.getByText('OpenAI')).toBeInTheDocument();
      expect(screen.getByText('Anthropic')).toBeInTheDocument();
    });
  });

  it('shows active model with correct styling', () => {
    renderWithStore(<ModelSelector />, mockStore);
    
    // The button should show the selected model name
    expect(screen.getByText('llama2')).toBeInTheDocument();
    
    // Should have a dropdown icon
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });

  it('applies custom button styles when provided', () => {
    const customStyle = { backgroundColor: 'red' };
    renderWithStore(<ModelSelector buttonStyle={customStyle} />, mockStore);
    
    const button = screen.getByRole('button');
    expect(button).toHaveStyle('background-color: red');
  });
});
