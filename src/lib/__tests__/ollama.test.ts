import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { chatStream, pullModelStream, type OllamaMessage, type OllamaChatOptions } from '../ollama';

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch as unknown as typeof fetch;

// Mock AbortController
const mockAbortController = {
  signal: 'mock-signal' as unknown as AbortSignal,
  abort: vi.fn(),
};
globalThis.AbortController = vi.fn(() => mockAbortController) as any;

describe('ollama', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('chatStream', () => {
    const mockMessages: OllamaMessage[] = [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' }
    ];

    const mockOptions: OllamaChatOptions = {
      temperature: 0.7,
      top_p: 0.9
    };

    it('makes POST request to correct endpoint with proper body', async () => {
      const mockResponse = {
        ok: true,
        body: {
          getReader: vi.fn(() => ({
            read: vi.fn().mockResolvedValue({ done: true, value: new Uint8Array() })
          }))
        }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        options: mockOptions,
        onDelta,
        onDone,
        onError
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'llama2',
            messages: mockMessages,
            options: mockOptions,
            stream: true
          }),
          signal: undefined
        }
      );
    });

    it('handles successful streaming response', async () => {
      const mockReader = {
        read: vi.fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"message":{"content":"Hello"}}\n') })
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"message":{"content":" world"}}\n') })
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"done":true,"total_duration":1000000}\n') })
          .mockResolvedValueOnce({ done: true, value: new Uint8Array() })
      };

      const mockResponse = {
        ok: true,
        body: { getReader: vi.fn(() => mockReader) }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onDelta).toHaveBeenCalledWith('Hello');
      expect(onDelta).toHaveBeenCalledWith(' world');
      expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ totalDurationMs: 1 }));
    });

    it('handles network errors', async () => {
      const networkError = new Error('Network failed');
      mockFetch.mockRejectedValue(networkError);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onError).toHaveBeenCalledWith(networkError);
      expect(onDelta).not.toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
    });

    it('handles non-OK responses', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        body: null
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Ollama chat failed: 500 Internal Server Error'
        })
      );
    });

    it('handles malformed JSON gracefully', async () => {
      const mockReader = {
        read: vi.fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{invalid json\n') })
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"message":{"content":"valid"}}\n') })
          .mockResolvedValueOnce({ done: true, value: new Uint8Array() })
      };

      const mockResponse = {
        ok: true,
        body: { getReader: vi.fn(() => mockReader) }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        onDelta,
        onDone,
        onError
      });

      // Should skip invalid JSON and process valid content
      expect(onDelta).toHaveBeenCalledWith('valid');
    });

    it('respects AbortSignal when provided', async () => {
      const mockResponse = {
        ok: true,
        body: {
          getReader: vi.fn(() => ({
            read: vi.fn().mockResolvedValue({ done: true, value: new Uint8Array() })
          }))
        }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onDelta = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await chatStream({
        baseUrl: 'http://localhost:11434',
        model: 'llama2',
        messages: mockMessages,
        signal: mockAbortController.signal,
        onDelta,
        onDone,
        onError
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          signal: mockAbortController.signal
        })
      );
    });
  });

  describe('pullModelStream', () => {
    it('makes POST request to pull endpoint', async () => {
      const mockResponse = {
        ok: true,
        body: {
          getReader: vi.fn(() => ({
            read: vi.fn().mockResolvedValue({ done: true, value: new Uint8Array() })
          }))
        }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onLog = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await pullModelStream({
        baseUrl: 'http://localhost:11434',
        name: 'llama2',
        onLog,
        onDone,
        onError
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/pull',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'llama2' }),
          signal: undefined
        }
      );
    });

    it('handles pull progress logs', async () => {
      const mockReader = {
        read: vi.fn()
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"status":"downloading"}\n') })
          .mockResolvedValueOnce({ done: false, value: new TextEncoder().encode('{"status":"complete"}\n') })
          .mockResolvedValueOnce({ done: true, value: new Uint8Array() })
      };

      const mockResponse = {
        ok: true,
        body: { getReader: vi.fn(() => mockReader) }
      };
      mockFetch.mockResolvedValue(mockResponse);

      const onLog = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await pullModelStream({
        baseUrl: 'http://localhost:11434',
        name: 'llama2',
        onLog,
        onDone,
        onError
      });

      expect(onLog).toHaveBeenCalledWith({ status: 'downloading' });
      expect(onLog).toHaveBeenCalledWith({ status: 'complete' });
      expect(onDone).toHaveBeenCalled();
    });

    it('handles pull errors', async () => {
      const pullError = new Error('Pull failed');
      mockFetch.mockRejectedValue(pullError);

      const onLog = vi.fn();
      const onDone = vi.fn();
      const onError = vi.fn();

      await pullModelStream({
        baseUrl: 'http://localhost:11434',
        name: 'llama2',
        onLog,
        onDone,
        onError
      });

      expect(onError).toHaveBeenCalledWith(pullError);
      expect(onLog).not.toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
    });
  });
});
