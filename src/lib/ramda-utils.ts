// Common functional utilities using Ramda
// Provides semantic helpers and composable predicates for the app

import { pipe, complement, isEmpty, prop, propEq, anyPass, allPass, isNil, is, includes, ifElse, always } from 'ramda';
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
 */
export const isValidChatMessage = (message: any): boolean => allPass([
  exists,                          // Message exists (not null/undefined)
  anyPass([                        // Either it's a user message OR a valid assistant message
    isUserMessage,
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
 * List of known OpenAI model names
 */
const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'];

/**
 * Determines if a model name belongs to OpenAI
 * Example: isOpenAIModel('gpt-4o') → true
 */
export const isOpenAIModel = (modelName: string) => includes(modelName, OPENAI_MODELS);

/**
 * Gets the provider name for a given model
 * Returns 'OpenAI' for OpenAI models, 'Ollama' for everything else
 * 
 * Example: getModelProvider('gpt-4o') → 'OpenAI'
 *          getModelProvider('llama2') → 'Ollama'
 */
export const getModelProvider = ifElse(
  (modelName: string) => includes(modelName, OPENAI_MODELS),  // If model is in OpenAI list
  always('OpenAI'),                                           // Return 'OpenAI'
  always('Ollama')                                            // Otherwise return 'Ollama'
);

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
