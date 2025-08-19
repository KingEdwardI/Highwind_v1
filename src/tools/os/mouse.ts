import { invoke } from '@tauri-apps/api/core';
import type { ToolDefinition } from '../types';

export type ClickArgs = { x: number; y: number };

export const clickAtTool: ToolDefinition<ClickArgs, { clicked: true }> = {
  name: 'os_click_at',
  description: 'Move the mouse to absolute screen coordinates and perform a left click.',
  title: 'Click at Coordinates',
  category: 'OS Control',
  keywords: ['mouse', 'click', 'input'],
  validateArgs: (args: unknown): asserts args is ClickArgs => {
    if (!args || typeof args !== 'object') throw new Error('Args must be an object');
    const { x, y } = args as Record<string, unknown>;
    if (typeof x !== 'number' || typeof y !== 'number') throw new Error('x and y must be numbers');
  },
  execute: async (args) => {
    await invoke('click_at', { args });
    return { clicked: true } as const;
  },
};


