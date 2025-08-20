import type { ToolDefinition } from '../../tools/types';
import { z } from 'zod';

type Args = { locale?: string; timeZone?: string };

// Be permissive: accept anything and pick valid string fields, ignore the rest
const argsSchema: z.ZodType<Args> = z.any().transform((input) => {
  if (!input || typeof input !== 'object') return {};
  const rec = input as Record<string, unknown>;
  return {
    locale: typeof rec.locale === 'string' ? rec.locale : undefined,
    timeZone: typeof rec.timeZone === 'string' ? rec.timeZone : undefined,
  };
});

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
  conversationRole: 'terminal',
  autoContinue: 'never',
  argsSchema,
  resultSchema,
  // MCP server fields
  scopes: ['time:read'],
  sideEffects: false,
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


