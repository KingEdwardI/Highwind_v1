import { z } from 'zod';
import { default as zodToJsonSchema } from 'zod-to-json-schema';
import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import { listToolDefs, type RegisteredTool } from '@highwind/tools';

// Maintain a bidirectional name map between original tool names and OpenAI-safe names
const originalToSanitized = new Map<string, string>();
const sanitizedToOriginal = new Map<string, string>();

const sanitizeToolName = (name: string): string => {
  // Replace any non [a-zA-Z0-9_-] with '_', collapse repeats, trim leading/trailing underscores
  const base = name
    .replace(/[^a-zA-Z0-9_-]/g, '_')  // Replace invalid chars with underscore
    .replace(/_+/g, '_')              // Collapse multiple underscores
    .replace(/^_+|_+$/g, '');         // Remove leading and trailing underscores
  
  // Ensure we have a valid name that starts with a letter or underscore
  const result = base || 'tool';
  
  // Double-check the result matches OpenAI's pattern
  if (!/^[a-zA-Z0-9_-]+$/.test(result)) {
    console.error(`Sanitized tool name "${result}" still doesn't match OpenAI pattern. Original: "${name}"`);
    return 'tool'; // Fallback to safe name
  }
  
  return result;
};

const registerNameMapping = (original: string, proposed: string): string => {
  let unique = proposed;
  let counter = 1;
  while (sanitizedToOriginal.has(unique) && sanitizedToOriginal.get(unique) !== original) {
    unique = `${proposed}_${counter++}`;
  }
  sanitizedToOriginal.set(unique, original);
  originalToSanitized.set(original, unique);
  return unique;
};

/**
 * OpenAI requires function.parameters to be a JSON Schema with type: 'object'.
 * Some Zod schemas (e.g. z.any().transform(...)) convert to a non-object JSON Schema.
 * To keep compatibility and be permissive, we coerce any non-object result to
 * an open-object schema with additionalProperties allowed.
 */
const ensureObjectSchema = (schema: unknown): Record<string, unknown> => {
  if (schema && typeof schema === 'object') {
    const obj = schema as Record<string, unknown>;
    if (obj.type === 'object') {
      // Ensure properties exists for safety
      return {
        type: 'object',
        properties: obj.properties ?? {},
        additionalProperties: obj.additionalProperties ?? true,
        required: Array.isArray(obj.required) ? obj.required : undefined,
      };
    }
  }
  // Fallback open object schema
  return { type: 'object', properties: {}, additionalProperties: true };
};

export const toOpenAITool = (tool: RegisteredTool): ChatCompletionTool => {
  let raw = tool.argsSchema
    ? zodToJsonSchema(tool.argsSchema as z.ZodTypeAny, tool.name)
    : { type: 'object', properties: {} };
  
  // Handle $ref schemas by resolving to the actual definition
  if (raw && typeof raw === 'object' && '$ref' in raw && 'definitions' in raw) {
    const refPath = (raw as any).$ref;
    if (refPath.startsWith('#/definitions/')) {
      const defName = refPath.replace('#/definitions/', '');
      const definitions = (raw as any).definitions;
      if (definitions && definitions[defName]) {
        raw = definitions[defName];
      }
    }
  }
  
  const parameters = ensureObjectSchema(raw);
  // Ensure tool name matches OpenAI pattern ^[a-zA-Z0-9_-]+$
  const sanitized = registerNameMapping(tool.name, sanitizeToolName(tool.name));

  // Debug logging for tool name conversion (only in development)
  if (process.env.NODE_ENV === 'development') {
    console.log(`🔧 Tool name conversion: "${tool.name}" → "${sanitized}"`);
  }

  return {
    type: 'function',
    function: {
      name: sanitized,
      description: tool.description,
      parameters,
    },
  };
};

export const listOpenAITools = (forceRebuild: boolean = false): ChatCompletionTool[] => {
  // Clear and rebuild if forced or if we don't have any mappings yet
  if (forceRebuild || sanitizedToOriginal.size === 0) {
    originalToSanitized.clear();
    sanitizedToOriginal.clear();
    console.log('🔧 Rebuilding OpenAI tool mappings...');
  }
  
  const tools = listToolDefs().map(toOpenAITool);
  console.log(`🔧 Generated ${tools.length} OpenAI tools, ${sanitizedToOriginal.size} name mappings`);
  return tools;
};

// Resolve an OpenAI function name back to the original registered tool name
export const getOriginalToolName = (openAIName: string): string => {
  return sanitizedToOriginal.get(openAIName) ?? openAIName;
};

// Clear the name mappings (useful for testing or when tools change)
export const clearNameMappings = (): void => {
  originalToSanitized.clear();
  sanitizedToOriginal.clear();
};


