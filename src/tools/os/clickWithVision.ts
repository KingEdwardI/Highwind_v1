import { Command } from '@tauri-apps/plugin-shell';
import type { ToolDefinition } from '../types';

type VisionClickArgs = {
  instruction: string;
  model?: string; // e.g., 'llava:latest'
  ollamaHost?: string; // default http://localhost:11434
  click?: boolean; // default true
};

type VisionClickResult = {
  ok: boolean;
  x?: number;
  y?: number;
  model?: string;
  error?: string;
};

export const clickWithVisionTool: ToolDefinition<VisionClickArgs, VisionClickResult> = {
  name: 'os_click_with_vision',
  description: 'Use a local vision model (e.g., LLaVA via Ollama) to interpret an instruction and click on the corresponding UI element on the current screen.',
  title: 'Click with Vision',
  category: 'OS Control',
  keywords: ['vision', 'llava', 'ollama', 'click', 'screenshot'],
  validateArgs: (args: unknown): asserts args is VisionClickArgs => {
    if (!args || typeof args !== 'object') throw new Error('Args must be an object');
    const { instruction } = args as Record<string, unknown>;
    if (typeof instruction !== 'string' || instruction.trim().length < 2) throw new Error('instruction is required');
  },
  execute: async (args) => {
    const model = args.model ?? 'llava:latest';
    const host = args.ollamaHost ?? 'http://localhost:11434';
    const doClick = args.click ?? true;

    const cmd = Command.create('tools-py/.venv/bin/python', [
      'tools-py/click_with_llava.py',
      '--instruction', args.instruction,
      '--model', model,
      '--ollama-host', host,
      ...(doClick ? ['--click'] as const : []),
    ]);
    const { code, stdout, stderr } = await cmd.execute();
    if (code !== 0) {
      return { ok: false, error: `llava tool failed (${code}): ${stderr}` };
    }
    try {
      const out = JSON.parse(stdout) as VisionClickResult;
      return out;
    } catch {
      return { ok: false, error: 'Invalid JSON from vision tool' };
    }
  }
};


