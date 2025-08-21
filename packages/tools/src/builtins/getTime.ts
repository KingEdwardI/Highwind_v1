import type { ToolDefinition } from '../types';
import { z } from 'zod';

type Args = { locale?: string; timeZone?: string };

// Explicit object schema so OpenAI JSON Schema conversion yields type: 'object'
const argsSchema: z.ZodType<Args> = z.object({
  locale: z.string().optional(),
  timeZone: z.string().optional(),
}).strip();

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
    const now = ctx.now ? ctx.now() : new Date();
    const iso = now.toISOString();
    const formatter = new Intl.DateTimeFormat(args?.locale || undefined, {
      dateStyle: 'full',
      timeStyle: 'long',
      timeZone: args?.timeZone,
    });
    return { iso, formatted: formatter.format(now) };
  },
};


