import type { ToolDefinition } from '../../tools/types';
import { z } from 'zod';

type Args = { text: string } | string;

const argsSchema = z.union([z.string(), z.object({ text: z.string() })]);
const resultSchema = z.object({ echoed: z.string() });

export const echoTool: ToolDefinition<Args, { echoed: string }> = {
  name: 'echo',
  description: 'Development tool: echo text for testing and debugging purposes only.',
  title: 'Text: echo',
  category: 'text',
  keywords: ['echo'],
  aliases: ['say'],
  requiresArgs: true,
  conversationRole: 'terminal',
  autoContinue: 'never',
  argsSchema,
  resultSchema,
  execute: async (args) => {
    const text = typeof args === 'string' ? args : args.text;
    return { echoed: text };
  },
};


