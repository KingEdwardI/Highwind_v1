import { z } from 'zod';
import { default as zodToJsonSchema } from 'zod-to-json-schema';
import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import { listToolDefs } from '../registry';
import type { RegisteredTool } from '../types';

export const toOpenAITool = (tool: RegisteredTool): ChatCompletionTool => {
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

export const listOpenAITools = (): ChatCompletionTool[] => {
  return listToolDefs().map(toOpenAITool);
};


