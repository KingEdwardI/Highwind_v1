import { z } from 'zod';
import type { ToolDefinition } from '../types';

export const openTool: ToolDefinition<
  { target: string },
  { ok: boolean; note?: string }
> = {
  name: 'os.open',
  description: 'Open a file path or URL on the host OS (stubbed in browser).',
  argsSchema: z.object({
    target: z.string().min(1), // file path or URL
  }),
  resultSchema: z.object({
    ok: z.boolean(),
    note: z.string().optional()
  }),
  scopes: ['os', 'shell'],
  sideEffects: true,
  execute: async ({ target }) => {
    // Minimal safe behavior: if URL, attempt window.open
    try {
      if (/^https?:\/\//i.test(target) && typeof window !== 'undefined') {
        window.open(target, '_blank', 'noopener,noreferrer');
        return { ok: true };
      }
      return { 
        ok: false, 
        note: 'Requires Tauri sidecar integration for non-URL targets.' 
      };
    } catch (error) {
      return { 
        ok: false, 
        note: 'Open not available in this environment.' 
      };
    }
  }
};
