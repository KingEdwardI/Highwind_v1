import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { anthropicChatStream, toAnthropicMessages, ANTHROPIC_MODELS, isValidAnthropicModel, type AnthropicMessage } from '../anthropic';

// Mock Anthropic SDK
const mockAnthropic = {
  messages: {
    create: vi.fn()
  }
};

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn(() => mockAnthropic)
}));

describe('anthropic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('anthropicChatStream', () => {
    const mockMessages: AnthropicMessage[] = [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' }
    ];

    const mockOptions = {
      temperature: 0.7,
      max_tokens: 1000,
      top_p: 0.9,
      top_k: 40
    };

    it('creates Anthropic client with correct configuration', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'test' } };
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-5-sonnet-20241022',
        messages: mockMessages,
        systemPrompt: 'You are a helpful assistant.',
        options: mockOptions,
        onDelta,
        onDone,
        onError
      });

      expect(mockAnthropic.messages.create).toHaveBeenCalledWith(
        {
          model: 'claude-3-5-sonnet-20241022',
          messages: [
            { role: 'user', content: 'Hello' },
            { role: 'assistant', content: 'Hi there!' }
          ],
          stream: true,
          max_tokens: 1000,
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40,
          system: 'You are a helpful assistant.'
        },
        { signal: undefined }
      );
    });

    it('handles streaming text deltas correctly', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello' } };
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: ' world' } };
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: '!' } };
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-haiku-20240307',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onDelta).toHaveBeenCalledTimes(3);
      expect(onDelta).toHaveBeenNthCalledWith(1, 'Hello');
      expect(onDelta).toHaveBeenNthCalledWith(2, ' world');
      expect(onDelta).toHaveBeenNthCalledWith(3, '!');
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(onError).not.toHaveBeenCalled();
    });

    it('tracks token usage from message events', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { 
            type: 'message_start', 
            message: { usage: { input_tokens: 15 } }
          };
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'test' } };
          yield { 
            type: 'message_delta',
            usage: { output_tokens: 8 }
          };
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-opus-20240229',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onDone).toHaveBeenCalledWith(
        expect.objectContaining({
          inputTokens: 15,
          outputTokens: 8,
          bytesReceived: expect.any(Number),
          totalDurationMs: expect.any(Number)
        })
      );
    });

    it('includes system prompt when provided', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-5-sonnet-20241022',
        messages: mockMessages,
        systemPrompt: 'You are a coding assistant.',
        onDelta,
        onDone,
        onError
      });

      expect(mockAnthropic.messages.create).toHaveBeenCalledWith(
        expect.objectContaining({
          system: 'You are a coding assistant.'
        }),
        expect.any(Object)
      );
    });

    it('omits system prompt when not provided', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-haiku-20240307',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      const callArgs = mockAnthropic.messages.create.mock.calls[0][0];
      expect(callArgs).not.toHaveProperty('system');
    });

    it('handles API errors properly', async () => {
      const error = new Error('Anthropic API Error');
      mockAnthropic.messages.create.mockRejectedValue(error);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-5-sonnet-20241022',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onError).toHaveBeenCalledWith(error);
      expect(onDelta).not.toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
    });

    it('handles abort signal correctly', async () => {
      const controller = new AbortController();
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          controller.abort();
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'test' } };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-5-sonnet-20241022',
        messages: mockMessages,
        signal: controller.signal,
        onDelta,
        onDone,
        onError
      });

      expect(onDone).toHaveBeenCalledWith(
        expect.objectContaining({
          totalDurationMs: expect.any(Number),
          bytesReceived: expect.any(Number)
        })
      );
      expect(onError).not.toHaveBeenCalled();
    });

    it('calls onRawChunk when provided', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'test' } };
          yield { type: 'message_stop' };
        }
      };

      mockAnthropic.messages.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();
      const onRawChunk = vi.fn();

      await anthropicChatStream({
        apiKey: 'test-key',
        model: 'claude-3-haiku-20240307',
        messages: mockMessages,
        onDelta,
        onDone,
        onError,
        onRawChunk
      });

      expect(onRawChunk).toHaveBeenCalledTimes(2);
      expect(onRawChunk).toHaveBeenCalledWith(
        expect.objectContaining({
          __anthropic_streaming: true,
          timestamp: expect.any(Number)
        })
      );
    });
  });

  describe('toAnthropicMessages', () => {
    it('converts app messages to Anthropic format', () => {
      const appMessages = [
        { isUser: true, text: 'Hello', id: '1', timestamp: '2023-01-01' },
        { isUser: false, text: 'Hi there!', id: '2', timestamp: '2023-01-01' }
      ];

      const result = toAnthropicMessages(appMessages);

      expect(result).toEqual([
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi there!' }
      ]);
    });

    it('handles empty messages array', () => {
      expect(toAnthropicMessages([])).toEqual([]);
    });

    it('properly maps user and assistant roles', () => {
      const appMessages = [
        { isUser: true, text: 'User message', id: '1', timestamp: '2023-01-01' },
        { isUser: false, text: 'Assistant message', id: '2', timestamp: '2023-01-01' },
        { isUser: true, text: 'Another user message', id: '3', timestamp: '2023-01-01' }
      ];

      const result = toAnthropicMessages(appMessages);

      expect(result[0].role).toBe('user');
      expect(result[1].role).toBe('assistant');
      expect(result[2].role).toBe('user');
    });
  });

  describe('model validation', () => {
    describe('ANTHROPIC_MODELS', () => {
      it('contains expected static models', () => {
        expect(ANTHROPIC_MODELS).toContain('claude-3-5-sonnet-20241022');
        expect(ANTHROPIC_MODELS).toContain('claude-3-opus-20240229');
        expect(ANTHROPIC_MODELS).toContain('claude-3-haiku-20240307');
      });

      it('is a const array that should not be modified', () => {
        // Note: TypeScript const arrays aren't runtime-readonly without Object.freeze
        // This test documents the intended immutability
        expect(ANTHROPIC_MODELS.length).toBeGreaterThan(0);
        expect(Array.isArray(ANTHROPIC_MODELS)).toBe(true);
      });
    });

    describe('isValidAnthropicModel', () => {
      it('validates known Anthropic models', () => {
        expect(isValidAnthropicModel('claude-3-5-sonnet-20241022')).toBe(true);
        expect(isValidAnthropicModel('claude-3-opus-20240229')).toBe(true);
        expect(isValidAnthropicModel('claude-3-haiku-20240307')).toBe(true);
      });

      it('rejects invalid models', () => {
        expect(isValidAnthropicModel('gpt-4o')).toBe(false);
        expect(isValidAnthropicModel('llama2')).toBe(false);
        expect(isValidAnthropicModel('')).toBe(false);
        expect(isValidAnthropicModel('random-model')).toBe(false);
      });
    });
  });
});
