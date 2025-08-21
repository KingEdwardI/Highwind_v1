import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { openaiChatStream, toOpenAIMessages, OPENAI_MODELS, isValidOpenAIModel, type OpenAIMessage } from '../openai';

// Mock OpenAI SDK
const mockOpenAI = {
  chat: {
    completions: {
      create: vi.fn()
    }
  }
};

vi.mock('openai', () => ({
  default: vi.fn(() => mockOpenAI)
}));

describe('openai', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('openaiChatStream', () => {
    const mockMessages: OpenAIMessage[] = [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' }
    ];

    const mockOptions = {
      temperature: 0.7,
      max_tokens: 1000,
      top_p: 0.9
    };

    it('creates OpenAI client with correct configuration', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { choices: [{ delta: { content: 'test' } }] };
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        options: mockOptions,
        onDelta,
        onDone,
        onError
      });

      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith(
        {
          model: 'gpt-4o',
          messages: [
            { role: 'user', content: 'Hello' },
            { role: 'assistant', content: 'Hi there!' }
          ],
          stream: true,
          temperature: 0.7,
          max_tokens: 1000,
          top_p: 0.9,
          frequency_penalty: undefined,
          presence_penalty: undefined,
        },
        { signal: undefined }
      );
    });

    it('handles streaming deltas correctly', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { choices: [{ delta: { content: 'Hello' } }] };
          yield { choices: [{ delta: { content: ' world' } }] };
          yield { choices: [{ delta: { content: '!' } }] };
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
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

    it('tracks token usage from stream', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { choices: [{ delta: { content: 'test' } }] };
          yield { 
            choices: [{ delta: { content: '' } }],
            usage: { prompt_tokens: 10, completion_tokens: 5 }
          };
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onDone).toHaveBeenCalledWith(
        expect.objectContaining({
          promptTokens: 10,
          completionTokens: 5,
          bytesReceived: expect.any(Number),
          totalDurationMs: expect.any(Number)
        })
      );
    });

    it('handles function calls in stream', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { 
            choices: [{ 
              delta: { 
                tool_calls: [{ 
                  id: 'call_123', 
                  function: { name: 'get_weather', arguments: '{"location"' }
                }]
              }
            }]
          };
          yield { 
            choices: [{ 
              delta: { 
                tool_calls: [{ 
                  id: 'call_123', 
                  function: { arguments: ': "NYC"}' }
                }]
              }
            }]
          };
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onDone).toHaveBeenCalledWith(
        expect.objectContaining({
          functionCalls: [
            {
              id: 'call_123',
              name: 'get_weather',
              arguments: '{"location": "NYC"}'
            }
          ]
        })
      );
    });

    it('handles API errors properly', async () => {
      const error = new Error('API Error');
      mockOpenAI.chat.completions.create.mockRejectedValue(error);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onError).toHaveBeenCalledWith(error);
      expect(onDelta).not.toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
    });

    it('retries with max_completion_tokens when max_tokens is unsupported', async () => {
      const unsupportedParamError = Object.assign(new Error("400 Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead."), { code: 'unsupported_parameter' });

      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { choices: [{ delta: { content: 'ok' } }] };
        }
      };

      // First call rejects, second call resolves
      mockOpenAI.chat.completions.create
        .mockRejectedValueOnce(unsupportedParamError)
        .mockResolvedValueOnce(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        options: { temperature: 0.7, max_tokens: 123 },
        onDelta,
        onDone,
        onError
      });

      // Ensure second call swapped to max_completion_tokens
      const secondCallArgs = mockOpenAI.chat.completions.create.mock.calls[1][0];
      expect(secondCallArgs.max_tokens).toBeUndefined();
      expect(secondCallArgs.max_completion_tokens).toBe(123);
      expect(onError).not.toHaveBeenCalled();
    });

    it('retries with temperature=1 when temperature value is unsupported', async () => {
      const unsupportedValueError = Object.assign(new Error("400 Unsupported value: 'temperature' does not support 0.7 with this model. Only the default (1) value is supported."), { code: 'unsupported_value' });

      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { choices: [{ delta: { content: 'ok' } }] };
        }
      };

      mockOpenAI.chat.completions.create
        .mockRejectedValueOnce(unsupportedValueError)
        .mockResolvedValueOnce(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
        messages: mockMessages,
        options: { temperature: 0.7, max_tokens: 50 },
        onDelta,
        onDone,
        onError
      });

      const secondCallArgs = mockOpenAI.chat.completions.create.mock.calls[1][0];
      expect(secondCallArgs.temperature).toBe(1);
      expect(onError).not.toHaveBeenCalled();
    });

    it('handles abort signal correctly', async () => {
      const controller = new AbortController();
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          controller.abort();
          yield { choices: [{ delta: { content: 'test' } }] };
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockStream);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await openaiChatStream({
        apiKey: 'test-key',
        model: 'gpt-4o',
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
  });

  describe('toOpenAIMessages', () => {
    it('converts app messages to OpenAI format', () => {
      const appMessages = [
        { isUser: true, text: 'Hello', id: '1', timestamp: '2023-01-01' },
        { isUser: false, text: 'Hi there!', id: '2', timestamp: '2023-01-01' }
      ];

      const result = toOpenAIMessages(appMessages);

      expect(result).toEqual([
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi there!' }
      ]);
    });

    it('handles empty messages array', () => {
      expect(toOpenAIMessages([])).toEqual([]);
    });

    it('handles messages with undefined text', () => {
      const appMessages = [
        { isUser: true, text: undefined, id: '1', timestamp: '2023-01-01' }
      ];

      const result = toOpenAIMessages(appMessages);

      expect(result).toEqual([
        { role: 'user', content: undefined }
      ]);
    });
  });

  describe('model validation', () => {
    describe('OPENAI_MODELS', () => {
      it('contains expected static models', () => {
        expect(OPENAI_MODELS).toContain('gpt-4o-mini');
        expect(OPENAI_MODELS).toContain('gpt-4o');
        expect(OPENAI_MODELS).toContain('gpt-4-turbo');
      });

      it('is a const array that should not be modified', () => {
        // Note: TypeScript const arrays aren't runtime-readonly without Object.freeze
        // This test documents the intended immutability
        expect(OPENAI_MODELS.length).toBeGreaterThan(0);
        expect(Array.isArray(OPENAI_MODELS)).toBe(true);
      });
    });

    describe('isValidOpenAIModel', () => {
      it('validates known OpenAI models', () => {
        expect(isValidOpenAIModel('gpt-4o')).toBe(true);
        expect(isValidOpenAIModel('gpt-4o-mini')).toBe(true);
        expect(isValidOpenAIModel('gpt-4-turbo')).toBe(true);
      });

      it('rejects invalid models', () => {
        expect(isValidOpenAIModel('llama2')).toBe(false);
        expect(isValidOpenAIModel('claude-3')).toBe(false);
        expect(isValidOpenAIModel('')).toBe(false);
        expect(isValidOpenAIModel('random-model')).toBe(false);
      });
    });
  });
});
