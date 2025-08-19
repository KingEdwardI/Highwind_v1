import type { ToolDefinition } from '../../tools/types';
import { z } from 'zod';

type Args = { locale?: string; timeZone?: string };

const argsSchema = z.object({
  locale: z.string().optional(),
  timeZone: z.string().optional(),
}).strict();

const resultSchema = z.object({
  iso: z.string(),
  formatted: z.string(),
});

export const getTimeTool: ToolDefinition<Args, { iso: string; formatted: string }> = {
  name: 'get_time',
  description: 'Return the current time.',
  title: 'Get time',
  category: 'system',
  keywords: ['time','date','clock','now'],
  aliases: ['time','clock'],
  requiresArgs: false,
  conversationRole: 'informational',
  argsSchema,
  resultSchema,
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


