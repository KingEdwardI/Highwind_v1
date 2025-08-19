import { z } from 'zod';
import { default as zodToJsonSchema } from 'zod-to-json-schema';
import { listToolDefs } from '../registry';
import type { RegisteredTool } from '../types';

export type OpenAIFunctionTool = {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters: unknown;
  };
};

export const toOpenAITool = (tool: RegisteredTool): OpenAIFunctionTool => {
  const parameters = tool.argsSchema
    ? zodToJsonSchema(tool.argsSchema as z.ZodTypeAny, tool.name)
    : { type: 'object', properties: {} };

  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters,
    },
  };
};

export const listOpenAITools = (): OpenAIFunctionTool[] => {
  return listToolDefs().map(toOpenAITool);
};


