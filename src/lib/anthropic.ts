// Anthropic chat streaming implementation
// Follows the same patterns as openai.ts and ollama.ts for consistency

import Anthropic from '@anthropic-ai/sdk';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';

export type AnthropicRole = 'user' | 'assistant';

export type AnthropicMessage = {
  role: AnthropicRole;
  content: string;
};

export type AnthropicChatOptions = {
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  top_k?: number;
};

export type AnthropicStreamParams = {
  apiKey: string;
  model: string;
  messages: AnthropicMessage[];
  systemPrompt?: string;
  options?: AnthropicChatOptions;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onDone: (summary: { totalDurationMs?: number; inputTokens?: number; outputTokens?: number; bytesReceived?: number }) => void;
  onError: (error: unknown) => void;
  onRawChunk?: (chunk: unknown) => void;
};

// Transform our message format to Anthropic's format
const toAnthropicMessage = (message: AnthropicMessage): MessageParam => ({
  role: message.role,
  content: message.content,
});

// Stream messages from Anthropic and invoke callbacks
export const anthropicChatStream = async ({ 
  apiKey, 
  model, 
  messages, 
  systemPrompt,
  options = {}, 
  signal, 
  onDelta, 
  onDone, 
  onError, 
  onRawChunk 
}: AnthropicStreamParams): Promise<void> => {
  let client: Anthropic;
  let totalBytes = 0;
  const startTime = Date.now();

  try {
    // Initialize Anthropic client
    client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true, // Since we're in a Tauri app
    });

    // Convert messages to Anthropic format
    const anthropicMessages = messages.map(toAnthropicMessage);

    // Create the stream with system prompt support
    const stream = await client.messages.create({
      model,
      messages: anthropicMessages,
      stream: true,
      max_tokens: options.max_tokens || 4096,
      temperature: options.temperature,
      top_p: options.top_p,
      top_k: options.top_k,
      ...(systemPrompt && { system: systemPrompt }),
    }, {
      signal,
    });

    let inputTokens = 0;
    let outputTokens = 0;

    // Process stream events
    for await (const messageStreamEvent of stream) {
      if (signal?.aborted) {
        break;
      }

      // Track bytes (rough estimate)
      totalBytes += JSON.stringify(messageStreamEvent).length;

      // Call raw chunk callback if provided
      if (onRawChunk) {
        onRawChunk({
          ...messageStreamEvent,
          __anthropic_streaming: true,
          timestamp: Date.now(),
        });
      }

      // Process different event types
      switch (messageStreamEvent.type) {
        case 'content_block_delta':
          if (messageStreamEvent.delta.type === 'text_delta') {
            onDelta(messageStreamEvent.delta.text);
          }
          break;
          
        case 'message_start':
          if (messageStreamEvent.message.usage) {
            inputTokens = messageStreamEvent.message.usage.input_tokens || 0;
          }
          break;
          
        case 'message_delta':
          if (messageStreamEvent.usage) {
            outputTokens = messageStreamEvent.usage.output_tokens || 0;
          }
          break;
          
        case 'message_stop':
          // Message completed
          break;
      }
    }

    // Calculate total duration
    const totalDurationMs = Date.now() - startTime;

    // Call completion callback
    onDone({
      totalDurationMs,
      inputTokens,
      outputTokens,
      bytesReceived: totalBytes,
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
export const toAnthropicMessages = (messages: any[]): AnthropicMessage[] => {
  return messages.map((message): AnthropicMessage => ({
    role: message.isUser ? 'user' : 'assistant',
    content: message.text as string,
  }));
};

// Available Anthropic models - based on current Claude model lineup
export const ANTHROPIC_MODELS = [
  'claude-3-5-sonnet-20241022',
  'claude-3-5-sonnet-20240620', 
  'claude-3-5-haiku-20241022',
  'claude-3-opus-20240229',
  'claude-3-sonnet-20240229',
  'claude-3-haiku-20240307'
] as const;

export type AnthropicModelName = typeof ANTHROPIC_MODELS[number];

// Validate if a model name is a valid Anthropic model
export const isValidAnthropicModel = (model: string): model is AnthropicModelName => {
  return ANTHROPIC_MODELS.includes(model as AnthropicModelName);
};
