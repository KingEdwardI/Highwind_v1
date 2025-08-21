import { z } from 'zod';
import { default as zodToJsonSchema } from 'zod-to-json-schema';
import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import { listToolDefs, type RegisteredTool } from '@highwind/tools';

// Maintain a bidirectional name map between original tool names and OpenAI-safe names
const originalToSanitized = new Map<string, string>();
const sanitizedToOriginal = new Map<string, string>();

const sanitizeToolName = (name: string): string => {
  // Replace any non [a-zA-Z0-9_-] with '_', collapse repeats, trim leading underscores
  const base = name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_+/, '');
  return base || 'tool';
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
  const raw = tool.argsSchema
    ? zodToJsonSchema(tool.argsSchema as z.ZodTypeAny, tool.name)
    : { type: 'object', properties: {} };
  const parameters = ensureObjectSchema(raw);
  // Ensure tool name matches OpenAI pattern ^[a-zA-Z0-9_-]+$
  const sanitized = registerNameMapping(tool.name, sanitizeToolName(tool.name));

  return {
    type: 'function',
    function: {
      name: sanitized,
      description: tool.description,
      parameters,
    },
  };
};

export const listOpenAITools = (): ChatCompletionTool[] => {
  // Reset mapping before regenerating
  originalToSanitized.clear();
  sanitizedToOriginal.clear();
  return listToolDefs().map(toOpenAITool);
};

// Resolve an OpenAI function name back to the original registered tool name
export const getOriginalToolName = (openAIName: string): string => {
  return sanitizedToOriginal.get(openAIName) ?? openAIName;
};


