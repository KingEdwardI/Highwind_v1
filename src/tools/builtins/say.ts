import type { ToolDefinition } from '../../tools/types';

type Args = { text: string };

export const sayTool: ToolDefinition<Args, { echoed: string }> = {
  name: 'say',
  description: 'Echo back the provided text.',
  validateArgs: (args: unknown): asserts args is Args => {
    const a = args as Record<string, unknown>;
    if (typeof a?.text !== 'string') throw new Error('text must be a string');
  },
  execute: async (args) => {
    return { echoed: args.text };
  },
};


