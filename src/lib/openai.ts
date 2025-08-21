// OpenAI chat streaming implementation
// Follows the same patterns as ollama.ts for consistency

import OpenAI from 'openai';
import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';

export type OpenAIRole = 'system' | 'user' | 'assistant';

export type OpenAIMessage = {
  role: OpenAIRole;
  content: string;
};

export type OpenAIChatOptions = {
  temperature?: number;
  max_tokens?: number;
  // Some newer OpenAI models require this instead of max_tokens
  max_completion_tokens?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
};

export type OpenAIFunctionCall = {
  id: string;
  name: string;
  arguments: string;
};

export type OpenAIStreamParams = {
  apiKey: string;
  model: string;
  messages: OpenAIMessage[];
  tools?: ChatCompletionTool[];
  tool_choice?: 'auto' | 'none';
  options?: OpenAIChatOptions;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onDone: (summary: { totalDurationMs?: number; promptTokens?: number; completionTokens?: number; bytesReceived?: number; functionCalls?: OpenAIFunctionCall[] }) => void;
  onError: (error: unknown) => void;
  onRawChunk?: (chunk: unknown) => void;
  onToolCall?: (call: OpenAIFunctionCall) => Promise<void>;
};

// Transform our message format to OpenAI's format
const toOpenAIMessage = (message: OpenAIMessage): ChatCompletionMessageParam => ({
  role: message.role,
  content: message.content,
});

// Stream chat completions from OpenAI and invoke callbacks
export const openaiChatStream = async ({ 
  apiKey, 
  model, 
  messages, 
  tools,
  tool_choice = 'auto',
  options = {}, 
  signal, 
  onDelta, 
  onDone, 
  onError, 
  onRawChunk,
  onToolCall
}: OpenAIStreamParams): Promise<void> => {
  let client: OpenAI;
  let totalBytes = 0;
  const startTime = Date.now();

  try {
    // Initialize OpenAI client
    client = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true, // Since we're in a Tauri app
    });

    // Convert messages to OpenAI format
    const openaiMessages = messages.map(toOpenAIMessage);

    // Prepare request payload with token parameter compatibility
    const baseRequest: Record<string, unknown> = {
      model,
      messages: openaiMessages,
      stream: true,
      tools: tools && tools.length > 0 ? tools : undefined,
      tool_choice: tools && tools.length > 0 ? tool_choice : undefined,
      temperature: options.temperature,
      top_p: options.top_p,
      frequency_penalty: options.frequency_penalty,
      presence_penalty: options.presence_penalty,
    };

    if (typeof options.max_completion_tokens === 'number') {
      baseRequest.max_completion_tokens = options.max_completion_tokens;
    } else if (typeof options.max_tokens === 'number') {
      baseRequest.max_tokens = options.max_tokens;
    }

    // Create the stream with fallback for models that require max_completion_tokens
    let stream;
    try {
      stream = await client.chat.completions.create(baseRequest as any, { signal });
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string } | undefined;
      const isUnsupportedParam =
        error?.code === 'unsupported_parameter' ||
        (typeof error?.message === 'string' &&
          error.message.includes("Unsupported parameter") &&
          error.message.includes("'max_tokens'"));

      if (isUnsupportedParam && 'max_tokens' in baseRequest) {
        const retryRequest = { ...baseRequest } as Record<string, unknown>;
        retryRequest.max_completion_tokens = retryRequest.max_tokens as number;
        delete (retryRequest as Record<string, unknown>).max_tokens;
        stream = await client.chat.completions.create(retryRequest as any, { signal });
      } else {
        const isUnsupportedValue =
          error?.code === 'unsupported_value' ||
          (typeof error?.message === 'string' && error.message.includes('Unsupported value'));

        if (isUnsupportedValue && typeof error?.message === 'string') {
          const paramMatch = error.message.match(/'([a-z_]+)'/i);
          const offending = paramMatch?.[1] as string | undefined;
          if (offending && offending in baseRequest) {
            const retryRequest = { ...baseRequest } as Record<string, unknown>;
            if (offending === 'temperature' && error.message.includes('Only the default (1)')) {
              retryRequest.temperature = 1;
            } else {
              delete retryRequest[offending];
            }
            stream = await client.chat.completions.create(retryRequest as any, { signal });
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
    }

    let promptTokens = 0;
    let completionTokens = 0;
    const functionCalls: OpenAIFunctionCall[] = [];

    // Process stream chunks
    for await (const chunk of stream) {
      if (signal?.aborted) {
        break;
      }

      // Track bytes (rough estimate)
      totalBytes += JSON.stringify(chunk).length;

      // Call raw chunk callback if provided
      if (onRawChunk) {
        onRawChunk({
          ...chunk,
          __openai_function_tracking: true,
          timestamp: Date.now(),
        });
      }

      // Process the chunk
      const choice = chunk.choices[0];
      if (choice?.delta?.content) {
        onDelta(choice.delta.content);
      }

      // Track function calls if present
      if (choice?.delta?.tool_calls) {
        for (const toolCall of choice.delta.tool_calls) {
          if (toolCall.id && toolCall.function) {
            const existingCall = functionCalls.find(fc => fc.id === toolCall.id);
            if (existingCall) {
              // Accumulate function arguments over multiple chunks
              if (toolCall.function.arguments) {
                existingCall.arguments += toolCall.function.arguments;
              }
            } else {
              functionCalls.push({
                id: toolCall.id,
                name: toolCall.function.name || '',
                arguments: toolCall.function.arguments || '',
              });
            }
          }
        }
      }

      // Check if we have a complete tool call that needs execution
      if (choice?.finish_reason === 'tool_calls' && functionCalls.length > 0 && onToolCall) {
        for (const call of functionCalls) {
          if (call.name && call.arguments) {
            try {
              await onToolCall(call);
            } catch (error) {
              console.error('Tool execution failed:', error);
            }
          }
        }
      }

      // Capture token usage if available (usually in the last chunk)
      if (chunk.usage) {
        promptTokens = chunk.usage.prompt_tokens || 0;
        completionTokens = chunk.usage.completion_tokens || 0;
      }
    }

    // Calculate total duration
    const totalDurationMs = Date.now() - startTime;

    // Call completion callback
    onDone({
      totalDurationMs,
      promptTokens,
      completionTokens,
      bytesReceived: totalBytes,
      functionCalls: functionCalls.length > 0 ? functionCalls : undefined,
    });

  } catch (error) {
    // Handle abort gracefully
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      const totalDurationMs = Date.now() - startTime;
      onDone({
        totalDurationMs,
        bytesReceived: totalBytes,
      });
      return;
    }

    onError(error);
  }
};

// Helper function to convert from the app's message format
export const toOpenAIMessages = (messages: any[]): OpenAIMessage[] => {
  return messages.map((message): OpenAIMessage => ({
    role: message.isUser ? 'user' : 'assistant',
    content: message.text as string,
  }));
};

// Available OpenAI models - matches the list in ramda-utils.ts
export const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'] as const;

export type OpenAIModelName = typeof OPENAI_MODELS[number];

// Validate if a model name is a valid OpenAI model
export const isValidOpenAIModel = (model: string): model is OpenAIModelName => {
  return OPENAI_MODELS.includes(model as OpenAIModelName);
};
