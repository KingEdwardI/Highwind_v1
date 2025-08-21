import { readFile } from '@tauri-apps/plugin-fs';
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
    const content = await readFile(args.path);
    const textContent = new TextDecoder('utf-8').decode(content);
    return {
      content: textContent,
      bytes: content.length,
    };
  },
};
