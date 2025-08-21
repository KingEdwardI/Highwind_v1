import { zodToJsonSchema } from 'zod-to-json-schema';
import type { z } from 'zod';

export const zodToJsonSchemaObject = (
  schema?: z.ZodType
): Record<string, unknown> => {
  if (!schema) {
    return { type: 'object', additionalProperties: true };
  }

  try {
    const jsonSchema = zodToJsonSchema(schema, {
      // Remove $schema field for cleaner output
      $refStrategy: 'none',
    });
    
    // Remove the $schema field if it exists
    if (typeof jsonSchema === 'object' && jsonSchema !== null && '$schema' in jsonSchema) {
      const { $schema, ...rest } = jsonSchema as any;
      return rest;
    }
    
    return jsonSchema as Record<string, unknown>;
  } catch (error) {
    // Fallback for schemas that can't be converted
    return { 
      type: 'object', 
      description: 'Schema conversion failed',
      additionalProperties: true 
    };
  }
};
