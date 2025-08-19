import type { ToolDefinition } from '../../tools/types';

type Args = { locale?: string; timeZone?: string };

export const getTimeTool: ToolDefinition<Args, { iso: string; formatted: string }> = {
  name: 'get_time',
  description: 'Return the current time.',
  title: 'Get time',
  category: 'system',
  keywords: ['time','date','clock','now'],
  aliases: ['time','clock'],
  requiresArgs: false,
  conversationRole: 'informational', // Usually want to continue after getting time
  validateArgs: (args: unknown): asserts args is Args => {
    if (args === undefined || args === null) return;
    const a = args as Record<string, unknown>;
    if (a.locale !== undefined && typeof a.locale !== 'string') throw new Error('locale must be a string');
    if (a.timeZone !== undefined && typeof a.timeZone !== 'string') throw new Error('timeZone must be a string');
  },
  execute: async (args, ctx) => {
    const now = ctx.now();
    const iso = now.toISOString();
    const formatter = new Intl.DateTimeFormat(args?.locale || undefined, {
      dateStyle: 'full',
      timeStyle: 'long',
      timeZone: args?.timeZone,
    });
    return { iso, formatted: formatter.format(now) };
  },
};


