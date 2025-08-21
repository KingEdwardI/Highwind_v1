import { z } from 'zod';
import type { ToolDefinition } from '../types';

const argsSchema = z.object({
  path: z.string().describe('Path to the file to read'),
});

const resultSchema = z.object({
  content: z.string().describe('File contents'),
  bytes: z.number().describe('File size in bytes'),
});

export const readFileTool: ToolDefinition<
  z.infer<typeof argsSchema>,
  z.infer<typeof resultSchema>
> = {
  name: 'porygon.fs.readFile',
  description: 'Read a UTF-8 text file. Provide the full path to the file you want to read.',
  argsSchema,
  resultSchema,
  scopes: ['fs:read'],
  sideEffects: false,
  
  async execute(args) {
    // Prefer Tauri plugin-fs if available (desktop app runtime)
    if (typeof window !== 'undefined' && (window as any).__TAURI__) {
      try {
        // Use vite-ignore so dev server doesn't try to pre-bundle/resolve the module when not present
        // Tauri v2 FS lives in @tauri-apps/plugin-fs
        const tauriFs = await import(/* @vite-ignore */ '@tauri-apps/plugin-fs');
        const content = await (tauriFs as any).readTextFile(args.path);
        return {
          content,
          bytes: new TextEncoder().encode(content).length,
        };
      } catch (e) {
        // Surface a helpful message but don't crash the web build
        throw new Error('Tauri file system plugin not available. Install @tauri-apps/plugin-fs and enable capabilities.');
      }
    }

    // Browser: no filesystem
    if (typeof window !== 'undefined') {
      throw new Error('File system access not available in browser environment. Use Tauri desktop app.');
    }

    // Node/test environment fallback
    try {
      const fs = await import('fs/promises');
      const content = await fs.readFile(args.path, 'utf-8');
      return {
        content,
        bytes: Buffer.byteLength(content, 'utf-8'),
      };
    } catch (nodeError) {
      throw new Error(`Failed to read file: ${nodeError instanceof Error ? nodeError.message : 'Unknown error'}`);
    }
  },
};
