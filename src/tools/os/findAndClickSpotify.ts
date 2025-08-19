import { Command } from '@tauri-apps/plugin-shell';
import type { ToolDefinition } from '../types';

type FindArgs = {
  templateBase64: string;
  scales?: number[];
  clickOffset?: { dx: number; dy: number };
};

type FindResult = {
  found: boolean;
  point?: { x: number; y: number };
};

export const clickSpotifyIconTool: ToolDefinition<FindArgs, FindResult> = {
  name: 'os_click_spotify_icon',
  description: 'Find the Spotify icon on the current screen and click it. Provide a base64-encoded template of the icon.',
  title: 'Click Spotify Icon',
  category: 'OS Control',
  keywords: ['spotify', 'icon', 'template', 'click'],
  validateArgs: (args: unknown): asserts args is FindArgs => {
    if (!args || typeof args !== 'object') throw new Error('Args must be an object');
    const { templateBase64, scales, clickOffset } = args as Record<string, unknown>;
    if (typeof templateBase64 !== 'string' || templateBase64.length < 16) throw new Error('templateBase64 required');
    if (scales && !Array.isArray(scales)) throw new Error('scales must be an array of numbers');
    if (Array.isArray(scales) && !scales.every(s => typeof s === 'number')) throw new Error('scales must be numbers');
    if (clickOffset && (typeof clickOffset !== 'object' || typeof (clickOffset as any).dx !== 'number' || typeof (clickOffset as any).dy !== 'number')) {
      throw new Error('clickOffset must be { dx, dy } numbers');
    }
  },
  execute: async (args) => {
    // TODO: later package as sidecar binary. For now, call local venv python.
    const python = Command.create('tools-py/.venv/bin/python', [
      'tools-py/click_spotify.py',
      '--template', args.templateBase64,
      '--threshold', '0.85',
      '--click'
    ]);
    const { code, stdout, stderr } = await python.execute();
    if (code !== 0) {
      throw new Error(`python click_spotify failed (${code}): ${stderr}`);
    }
    const out = JSON.parse(stdout || '{}') as { ok?: boolean; found?: boolean; x?: number; y?: number };
    if (!out.ok) return { found: false };
    if (!out.found) return { found: false };
    return { found: true, point: { x: out.x!, y: out.y! } };
  }
};


