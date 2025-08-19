import type { ToolDefinition } from '../../tools/types';

type Args = { text: string } | string;

export const sayTool: ToolDefinition<Args, { echoed: string }> = {
  name: 'say',
  description: 'Development tool: echo text for testing and debugging purposes only.',
  title: 'Text: echo',
  category: 'text',
  keywords: ['echo'],
  aliases: ['echo'],
  requiresArgs: true,
  conversationRole: 'terminal', // Don't auto-continue after say
  validateArgs: (args: unknown): asserts args is Args => {
    if (typeof args === 'string') return;
    const a = args as Record<string, unknown>;
    if (typeof a?.text !== 'string') throw new Error('text must be a string');
  },
  execute: async (args) => {
    const text = typeof args === 'string' ? args : args.text;
    return { echoed: text };
  },
};


