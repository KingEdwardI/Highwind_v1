import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Theme } from '@radix-ui/themes';
import { CredentialsSection } from '../CredentialsSection';
import axios from 'axios';

// Mock axios
vi.mock('axios');
const mockAxios = vi.mocked(axios);

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <Theme>
      {component}
    </Theme>
  );
};

describe('CredentialsSection', () => {
  const mockProps = {
    openaiApiKey: '',
    onOpenaiApiKeyChange: vi.fn(),
    anthropicApiKey: '',
    onAnthropicApiKeyChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAxios.get.mockClear();
  });

  it('renders API key input fields', () => {
    renderWithTheme(<CredentialsSection {...mockProps} />);
    
    expect(screen.getByLabelText(/openai api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/anthropic api key/i)).toBeInTheDocument();
  });

  it('displays current API key values', () => {
    const propsWithKeys = {
      ...mockProps,
      openaiApiKey: 'sk-test123',
      anthropicApiKey: 'ant-test456',
    };
    
    renderWithTheme(<CredentialsSection {...propsWithKeys} />);
    
    expect(screen.getByDisplayValue('sk-test123')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ant-test456')).toBeInTheDocument();
  });

  it('calls onChange handlers when API keys are updated', async () => {
    const user = userEvent.setup();
    renderWithTheme(<CredentialsSection {...mockProps} />);
    
    const openaiInput = screen.getByLabelText(/openai api key/i);
    await user.type(openaiInput, 'sk-newkey123');
    
    expect(mockProps.onOpenaiApiKeyChange).toHaveBeenCalledWith('sk-newkey123');
  });

  it('toggles API key visibility when eye icon is clicked', async () => {
    const user = userEvent.setup();
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-secret123' };
    
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const openaiInput = screen.getByDisplayValue('sk-secret123');
    expect(openaiInput).toHaveAttribute('type', 'password');
    
    const toggleButton = screen.getAllByRole('button')[0]; // First toggle button (OpenAI)
    await user.click(toggleButton);
    
    expect(openaiInput).toHaveAttribute('type', 'text');
  });

  it('tests OpenAI connection successfully', async () => {
    mockAxios.get.mockResolvedValueOnce({ status: 200 });
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-valid123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    expect(mockAxios.get).toHaveBeenCalledWith(
      'https://api.openai.com/v1/models',
      expect.objectContaining({
        headers: {
          'Authorization': 'Bearer sk-valid123',
        },
        timeout: 10000,
      })
    );
    
    await waitFor(() => {
      expect(screen.getByText(/connected successfully/i)).toBeInTheDocument();
    });
  });

  it('handles OpenAI connection failure', async () => {
    mockAxios.get.mockRejectedValueOnce(new Error('Invalid API key'));
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-invalid123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(screen.getByText(/connection failed/i)).toBeInTheDocument();
    });
  });

  it('tests Anthropic connection successfully', async () => {
    mockAxios.post.mockResolvedValueOnce({ status: 200 });
    
    const propsWithKey = { ...mockProps, anthropicApiKey: 'ant-valid123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test anthropic/i });
    fireEvent.click(testButton);
    
    expect(mockAxios.post).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        model: 'claude-3-haiku-20240307',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'test' }],
      }),
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-api-key': 'ant-valid123',
        }),
        timeout: 10000,
      })
    );
    
    await waitFor(() => {
      expect(screen.getByText(/anthropic connected/i)).toBeInTheDocument();
    });
  });

  it('shows loading state during connection tests', async () => {
    // Mock a slow response
    mockAxios.get.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve({ status: 200 }), 1000)));
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-test123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    // Should show loading state
    expect(screen.getByText(/testing/i)).toBeInTheDocument();
    
    // Button should be disabled during testing
    expect(testButton).toBeDisabled();
  });

  it('prevents testing with empty API key', async () => {
    renderWithTheme(<CredentialsSection {...mockProps} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(screen.getByText(/api key is required/i)).toBeInTheDocument();
    });
    
    expect(mockAxios.get).not.toHaveBeenCalled();
  });

  it('handles network timeout errors gracefully', async () => {
    const timeoutError = new Error('timeout of 10000ms exceeded');
    timeoutError.name = 'ECONNABORTED';
    mockAxios.get.mockRejectedValueOnce(timeoutError);
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-test123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(screen.getByText(/connection timed out/i)).toBeInTheDocument();
    });
  });

  it('handles 401 unauthorized errors appropriately', async () => {
    const unauthorizedError = {
      response: { status: 401 },
      message: 'Request failed with status code 401'
    };
    mockAxios.get.mockRejectedValueOnce(unauthorizedError);
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-invalid123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(screen.getByText(/invalid api key/i)).toBeInTheDocument();
    });
  });

  it('resets status when API key is changed after testing', async () => {
    const user = userEvent.setup();
    mockAxios.get.mockResolvedValueOnce({ status: 200 });
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-test123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    // Test connection successfully
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      expect(screen.getByText(/connected successfully/i)).toBeInTheDocument();
    });
    
    // Change API key
    const openaiInput = screen.getByLabelText(/openai api key/i);
    await user.clear(openaiInput);
    await user.type(openaiInput, 'sk-different123');
    
    // Success status should be reset
    expect(screen.queryByText(/connected successfully/i)).not.toBeInTheDocument();
  });

  it('displays appropriate status badges for different connection states', async () => {
    mockAxios.get.mockResolvedValueOnce({ status: 200 });
    
    const propsWithKey = { ...mockProps, openaiApiKey: 'sk-test123' };
    renderWithTheme(<CredentialsSection {...propsWithKey} />);
    
    // Test successful connection
    const testButton = screen.getByRole('button', { name: /test openai/i });
    fireEvent.click(testButton);
    
    await waitFor(() => {
      // Should show green success badge
      const successBadge = screen.getByText(/connected successfully/i);
      expect(successBadge).toBeInTheDocument();
    });
  });

  it('allows both OpenAI and Anthropic keys to be tested independently', async () => {
    mockAxios.get.mockResolvedValueOnce({ status: 200 }); // OpenAI
    mockAxios.post.mockResolvedValueOnce({ status: 200 }); // Anthropic
    
    const propsWithBothKeys = {
      ...mockProps,
      openaiApiKey: 'sk-openai123',
      anthropicApiKey: 'ant-anthropic456',
    };
    
    renderWithTheme(<CredentialsSection {...propsWithBothKeys} />);
    
    const openaiTestButton = screen.getByRole('button', { name: /test openai/i });
    const anthropicTestButton = screen.getByRole('button', { name: /test anthropic/i });
    
    // Test both connections
    fireEvent.click(openaiTestButton);
    fireEvent.click(anthropicTestButton);
    
    await waitFor(() => {
      expect(screen.getByText(/connected successfully/i)).toBeInTheDocument();
      expect(screen.getByText(/anthropic connected/i)).toBeInTheDocument();
    });
    
    expect(mockAxios.get).toHaveBeenCalledTimes(1);
    expect(mockAxios.post).toHaveBeenCalledTimes(1);
  });
});
