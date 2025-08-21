import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInput } from '../ChatInput';

// Mock the Tooltip component for tests since we don't have a provider setup
vi.mock('@radix-ui/themes', async () => {
  const actual = await vi.importActual('@radix-ui/themes');
  return {
    ...actual,
    Tooltip: ({ children, content }: any) => (
      <div title={content}>
        {children}
      </div>
    )
  };
});

// Mock the dependencies
vi.mock('../../../store/hooks', () => ({
  useAppSelector: vi.fn(),
  // Provide a no-op dispatch function by default
  useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../hooks/useDebounce', () => ({
  useDebounce: vi.fn((value) => value),
}));

vi.mock('../../CommandMenu', () => ({
  CommandMenu: () => <div data-testid="command-menu">Command Menu</div>,
  useCommandItems: vi.fn(),
}));

vi.mock('../../CommandInspector', () => ({
  CommandInspector: ({ name, description, onClose, onRun }: any) => (
    <div data-testid="command-inspector">
      <span>{name}</span>
      <span>{description}</span>
      <button onClick={onClose}>Close</button>
      <button onClick={onRun}>Run</button>
    </div>
  ),
}));

vi.mock('../MessageHandler', () => ({
  useMessageHandler: vi.fn(),
}));

vi.mock('../../../lib/ramda-utils', () => ({
  hasItems: vi.fn(),
  isOpenAIModel: vi.fn(),
  isAnthropicModel: vi.fn(),
}));

import { useAppSelector } from '../../../store/hooks';
import { useCommandItems } from '../../CommandMenu';
import { useMessageHandler } from '../MessageHandler';
import { hasItems, isOpenAIModel, isAnthropicModel } from '../../../lib/ramda-utils';

const mockUseAppSelector = vi.mocked(useAppSelector);
const mockUseCommandItems = vi.mocked(useCommandItems);
const mockUseMessageHandler = vi.mocked(useMessageHandler);
const mockHasItems = vi.mocked(hasItems);
const mockIsOpenAIModel = vi.mocked(isOpenAIModel);
const mockIsAnthropicModel = vi.mocked(isAnthropicModel);

describe('ChatInput', () => {
  const mockHandleSendMessage = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Simplified mocks - just the essentials
    mockUseAppSelector.mockImplementation((selector: any) => {
      const src = selector?.toString?.() ?? '';
      if (src.includes('state.chat')) {
        return { selectedModel: 'llama2:7b', isLoading: false, activeAbortId: null };
      }
      if (src.includes('state.models')) {
        return { ollamaModels: ['llama2:7b', 'mistral:7b'] };
      }
      if (src.includes('credentials')) {
        return { openaiApiKey: 'test-key', anthropicApiKey: 'test-key' };
      }
      return {};
    });
    
    mockUseCommandItems.mockReturnValue([]);
    mockUseMessageHandler.mockReturnValue({ handleSendMessage: mockHandleSendMessage });
    mockHasItems.mockReturnValue(false);
    
    // Set up provider detection mocks
    mockIsOpenAIModel.mockReturnValue(false); // Default to non-OpenAI (Ollama model)
    mockIsAnthropicModel.mockReturnValue(false); // Default to non-Anthropic (Ollama model)
  });

  it('renders chat input with send button', () => {
    render(<ChatInput />);
    
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('sends message when Enter is pressed', async () => {
    const user = userEvent.setup();
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello world');
    await user.keyboard('{Enter}');
    
    expect(mockHandleSendMessage).toHaveBeenCalledWith('Hello world');
  });

  it('does not send empty messages', async () => {
    const user = userEvent.setup();
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, '   ');
    await user.keyboard('{Enter}');
    
    expect(mockHandleSendMessage).not.toHaveBeenCalled();
  });

  it('does not send message when loading', async () => {
    mockUseAppSelector.mockImplementation((selector: any) => {
      const src = selector?.toString?.() ?? '';
      if (src.includes('state.chat')) {
        return { selectedModel: 'llama2:7b', isLoading: true, activeAbortId: null };
      }
      if (src.includes('state.models')) {
        return { ollamaModels: ['llama2:7b', 'mistral:7b'] };
      }
      return {};
    });

    const user = userEvent.setup();
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello world');
    await user.keyboard('{Enter}');
    
    expect(mockHandleSendMessage).not.toHaveBeenCalled();
  });

  it('sends message regardless of model (validation at listener level)', async () => {
    const user = userEvent.setup();
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello world');
    await user.keyboard('{Enter}');
    
    // With simplified logic, UI always allows sending - validation happens in message listeners
    expect(mockHandleSendMessage).toHaveBeenCalledWith('Hello world');
  });

  it('shows command menu when typing colon', async () => {
    const user = userEvent.setup();
    mockHasItems.mockReturnValue(true);
    mockUseCommandItems.mockReturnValue([
      { name: 'echo', hint: 'Echo a message' },
      { name: 'time', hint: 'Get current time' },
    ]);
    
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, ':');
    
    expect(screen.getByTestId('command-menu')).toBeInTheDocument();
  });

  it('navigates command menu with arrow keys', async () => {
    const user = userEvent.setup();
    mockHasItems.mockReturnValue(true);
    mockUseCommandItems.mockReturnValue([
      { name: 'echo', hint: 'Echo a message' },
      { name: 'time', hint: 'Get current time' },
    ]);
    
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, ':');
    
    // Navigate down
    await user.keyboard('{ArrowDown}');
    // Navigate up
    await user.keyboard('{ArrowUp}');
    
    // Should still be visible
    expect(screen.getByTestId('command-menu')).toBeInTheDocument();
  });

  it('selects command with Enter and shows inspector', async () => {
    const user = userEvent.setup();
    mockHasItems.mockReturnValue(true);
    mockUseCommandItems.mockReturnValue([
      { name: 'echo', hint: 'Echo a message' },
    ]);
    
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, ':');
    await user.keyboard('{Enter}');
    
    expect(screen.getByTestId('command-inspector')).toBeInTheDocument();
    expect(screen.getByText('echo')).toBeInTheDocument();
    expect(screen.getByText('Echo a message')).toBeInTheDocument();
  });

  it('hides command menu with Escape', async () => {
    const user = userEvent.setup();
    mockHasItems.mockReturnValue(true);
    mockUseCommandItems.mockReturnValue([
      { name: 'echo', hint: 'Echo a message' },
    ]);
    
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, ':');
    expect(screen.getByTestId('command-menu')).toBeInTheDocument();
    
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('command-menu')).not.toBeInTheDocument();
  });

  it('allows Shift+Enter for new lines', async () => {
    const user = userEvent.setup();
    render(<ChatInput />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, 'Hello');
    await user.keyboard('{Shift>}{Enter}');
    
    expect(mockHandleSendMessage).not.toHaveBeenCalled();
    expect(input).toHaveValue('Hello\n');
  });

  it('shows consistent placeholder regardless of model', () => {
    render(<ChatInput />);
    
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('placeholder', 'Type a message... (: for commands)');
  });
});
