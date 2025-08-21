import { z } from 'zod';
import type { ToolDefinition } from '../types';

const argsSchema = z.object({
  path: z.string().describe('Path to the directory to list'),
});

const resultSchema = z.object({
  entries: z.array(z.object({
    name: z.string().describe('Entry name (file or directory name)'),
    isFile: z.boolean().describe('True if this is a file'),
    isDirectory: z.boolean().describe('True if this is a directory'),
    isSymlink: z.boolean().describe('True if this is a symlink'),
  })).describe('Directory entries'),
  count: z.number().describe('Number of entries in the directory'),
});

export const listDirTool: ToolDefinition<
  z.infer<typeof argsSchema>,
  z.infer<typeof resultSchema>
> = {
  name: 'porygon.fs.listDir',
  description: 'List contents of a directory. Use "." for current directory, or provide an absolute path like "/Users/eddie/workspace/Highwind_v2".',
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
        const entries = await (tauriFs as any).readDir(args.path);
        
        return {
          entries: entries.map((entry: any) => ({
            name: entry.name,
            isFile: entry.isFile,
            isDirectory: entry.isDirectory,
            isSymlink: entry.isSymlink,
          })),
          count: entries.length,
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
      const entries = await fs.readdir(args.path, { withFileTypes: true });
      
      return {
        entries: entries.map((entry) => ({
          name: entry.name,
          isFile: entry.isFile(),
          isDirectory: entry.isDirectory(),
          isSymlink: entry.isSymbolicLink(),
        })),
        count: entries.length,
      };
    } catch (nodeError) {
      throw new Error(`Failed to list directory: ${nodeError instanceof Error ? nodeError.message : 'Unknown error'}`);
    }
  },
};
