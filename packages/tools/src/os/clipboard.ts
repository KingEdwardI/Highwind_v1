import { z } from 'zod';
import type { ToolDefinition } from '../types';

export const clipboardWriteTool: ToolDefinition<
  { text: string },
  { ok: boolean }
> = {
  name: 'os.clipboard.write',
  description: 'Write text to the system clipboard.',
  argsSchema: z.object({ text: z.string().min(1) }),
  resultSchema: z.object({ ok: z.boolean() }),
  scopes: ['os', 'clipboard'],
  sideEffects: true,
  execute: async ({ text }) => {
    // Web-safe implementation
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return { ok: true };
      } catch (error) {
        console.warn('Clipboard write failed:', error);
        return { ok: false };
      }
    }
    
    // Tauri fallback (later): use @tauri-apps/api/clipboard
    // TODO: Add Tauri implementation when integrating sidecar
    return { ok: false };
  }
};
