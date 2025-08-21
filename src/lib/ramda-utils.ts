// Common functional utilities using Ramda
// Provides semantic helpers and composable predicates for the app

import { pipe, complement, isEmpty, prop, propEq, anyPass, allPass, isNil, is, includes } from 'ramda';
import type { OllamaMessage } from '../lib/ollama';

// =============================================================================
// SEMANTIC ARRAY/OBJECT HELPERS
// =============================================================================

/**
 * More semantic than `.length > 0` - reads as "has items"
 * Example: hasItems(menuItems) instead of menuItems.length > 0
 */
export const hasItems = complement(isEmpty);

/**
 * Semantic alias for isEmpty - reads clearly in conditions
 * Example: if (isEmptyArray(models)) { ... }
 */
export const isEmptyArray = isEmpty;

/**
 * Checks if value exists and is not null/undefined
 * More semantic than manual null checks
 */
export const exists = complement(isNil);

// =============================================================================
// MESSAGE FILTERING PREDICATES
// =============================================================================

/**
 * Checks if a message is from a user
 */
export const isUserMessage = prop('isUser');

/**
 * Checks if a message is a tool execution message
 */
export const isToolMessage = propEq('kind', 'tool');

/**
 * Checks if a message has error indicators
 * Returns true if message has any error markers
 */
export const isErrorMessage = (message: any): boolean => anyPass([
  propEq('model', 'Error'),        // Model is set to 'Error'
  propEq('status', 'failed'),      // Status shows failure
  prop('errorDetails')             // Has error details object
])(message);

/**
 * Checks if a message should be included in chat history
 * Filters out null messages, tool messages, and error messages for non-user messages
 * Includes system messages for proper context
 */
export const isValidChatMessage = (message: any): boolean => allPass([
  exists,                          // Message exists (not null/undefined)
  anyPass([                        // Either it's a user message, system message, OR a valid assistant message
    isUserMessage,
    propEq('kind', 'system'),      // Include system messages
    allPass([
      complement(isToolMessage),   // Not a tool message
      complement(isErrorMessage)   // Not an error message
    ])
  ])
])(message);

// =============================================================================
// MODEL PROVIDER LOGIC
// =============================================================================

/**
 * List of known static OpenAI model names (fallback)
 */
const STATIC_OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'];

/**
 * List of known static Anthropic model names (fallback)
 */
const STATIC_ANTHROPIC_MODELS = [
  'claude-3-5-sonnet-20241022',
  'claude-3-5-sonnet-20240620', 
  'claude-3-5-haiku-20241022',
  'claude-3-opus-20240229',
  'claude-3-sonnet-20240229',
  'claude-3-haiku-20240307'
];

/**
 * Determines if a model name belongs to OpenAI using pattern matching
 * This is more flexible than a hardcoded list and handles dynamic models
 * Example: isOpenAIModel('gpt-4o') → true, isOpenAIModel('o1-mini') → true
 */
export const isOpenAIModel = (modelName: string): boolean => {
  if (!modelName) return false;
  const name = modelName.toLowerCase();

  // Heuristic: local/Ollama-style tags (e.g. ":7b", ":20b") imply non-OpenAI
  // Also exclude obvious open-source markers so we don't misroute to OpenAI
  if (name.includes(':')) return false;
  if (/(^|\W)(oss|open-source|gguf)($|\W)/.test(name)) return false;
  
  // Check static models first for backward compatibility
  if (includes(modelName, STATIC_OPENAI_MODELS)) return true;
  
  // Pattern-based detection for all OpenAI models
  
  // OpenAI model patterns
  const openaiPatterns = [
    /^gpt-/, // GPT series (gpt-3.5, gpt-4, gpt-5, etc.)
    /^o[1-9]/, // O-series reasoning models (o1, o3, o4, etc.)
    /^chatgpt/, // ChatGPT models
    /^text-davinci/, // Legacy completion models  
    /^text-curie/, // Legacy models
    /^text-babbage/, // Legacy models
    /^text-ada/, // Legacy models
    /^davinci/, // Legacy models
    /^curie/, // Legacy models
    /^babbage/, // Legacy models
    /^ada/, // Legacy models
  ];
  
  return openaiPatterns.some(pattern => pattern.test(name));
};

/**
 * Gets the provider name for a given model
 * Returns 'OpenAI', 'Anthropic', or 'Ollama'
 * 
 * Example: getModelProvider('gpt-4o') → 'OpenAI'
 *          getModelProvider('claude-3-5-sonnet') → 'Anthropic'
 *          getModelProvider('llama2') → 'Ollama'
 */
export const getModelProvider = (modelName: string): 'OpenAI' | 'Anthropic' | 'Ollama' => {
  if (isOpenAIModel(modelName)) return 'OpenAI';
  if (isAnthropicModel(modelName)) return 'Anthropic';
  return 'Ollama';
};

/**
 * Determines if a model name belongs to Anthropic using pattern matching
 * This is more flexible than a hardcoded list and handles dynamic models
 * Example: isAnthropicModel('claude-3-5-sonnet') → true
 */
export const isAnthropicModel = (modelName: string): boolean => {
  if (!modelName) return false;
  
  // Check static models first for backward compatibility
  if (includes(modelName, STATIC_ANTHROPIC_MODELS)) return true;
  
  // Pattern-based detection for all Anthropic models
  const name = modelName.toLowerCase();
  
  // Anthropic model patterns
  const anthropicPatterns = [
    /^claude/, // Claude series (claude-3, claude-3-5, etc.)
    /^anthropic/, // Future anthropic models
  ];
  
  return anthropicPatterns.some(pattern => pattern.test(name));
};

/**
 * Determines if a model is served by Ollama (not OpenAI or Anthropic)
 * 
 * Example: isOllamaModel('llama2') → true, isOllamaModel('gpt-4') → false
 */
export const isOllamaModel = (modelName: string): boolean => {
  return !isOpenAIModel(modelName) && !isAnthropicModel(modelName);
};

/**
 * Determines if a model has reasoning/thinking capabilities
 * These models can do step-by-step reasoning and "think" through problems
 * Uses API-based detection when available, falls back to pattern matching
 */
export const isReasoningModel = (modelName: string, ollamaCapabilities?: Record<string, any>): boolean => {
  if (!modelName) return false;
  
  // For Ollama models, check API-based capabilities first
  if (ollamaCapabilities && ollamaCapabilities[modelName]) {
    return ollamaCapabilities[modelName].hasThinking === true;
  }
  
  const name = modelName.toLowerCase();
  
  // OpenAI reasoning models (O-series) - API doesn't provide capability metadata
  if (/^o[1-9]/.test(name)) return true;
  
  // Anthropic reasoning models - Claude models with strong reasoning capabilities
  const anthropicReasoningPatterns = [
    /claude-3\.5.*sonnet/,    // Claude 3.5 Sonnet (strongest reasoning)
    /claude-3.*opus/,         // Claude 3 Opus (strong reasoning)
    /claude.*sonnet/,         // Future Sonnet models
    /claude.*opus/,           // Future Opus models
  ];
  
  if (anthropicReasoningPatterns.some(pattern => pattern.test(name))) return true;
  
  // Ollama reasoning models (fallback patterns when API data not available)
  const ollamaReasoningPatterns = [
    /deepseek.*r1/,           // DeepSeek-R1 reasoning models
    /qwen.*cot/,              // Qwen Chain-of-Thought models  
    /qwen.*reasoning/,        // Qwen reasoning variants
    /llama.*reasoning/,       // Llama reasoning variants
    /mistral.*reasoning/,     // Mistral reasoning variants
    /reasoning/,              // Generic reasoning models
    /cot/,                    // Chain-of-thought models
    /think/,                  // Models with "think" in the name
    /step.*by.*step/,         // Step-by-step reasoning models
  ];
  
  return ollamaReasoningPatterns.some(pattern => pattern.test(name));
};

// =============================================================================
// ARRAY TRANSFORMATION HELPERS
// =============================================================================

/**
 * Maps over messages and transforms them to OllamaMessage format
 * Used in message history building
 */
export const toOllamaMessage = (message: any): OllamaMessage => ({
  role: message.isUser ? 'user' : 'assistant',
  content: message.text as string
});

/**
 * Filters an array of messages to only include valid chat messages
 * Combines the filtering logic into a single, reusable function
 */
export const filterValidMessages = pipe(
  // First ensure we have an array and filter out invalid items
  (messages: unknown[]) => messages.filter(exists),
  // Then apply the chat message validation
  (messages: any[]) => messages.filter(isValidChatMessage)
);

// =============================================================================
// TYPE GUARDS WITH RAMDA
// =============================================================================

/**
 * Type-safe string check using Ramda
 */
export const isString = is(String);

/**
 * Type-safe object check using Ramda
 */
export const isObject = is(Object);

/**
 * Checks if a value is a non-empty string
 */
export const isNonEmptyString = allPass([
  isString,
  complement(isEmpty)
]);

// =============================================================================
// UTILITY COMPOSITIONS
// =============================================================================

/**
 * Gets the last item from an array that matches a predicate
 * Useful for finding the most recent valid message
 * 
 * Example: getLastMatching(isValidMessage, messages)
 */
export const getLastMatching = <T>(predicate: (item: T) => boolean, array: T[]): T | undefined => {
  const filtered = array.filter(predicate);
  return filtered.length > 0 ? filtered[filtered.length - 1] : undefined;
};
