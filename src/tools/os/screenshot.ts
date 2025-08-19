import { invoke } from '@tauri-apps/api/core';
import type { ToolDefinition } from '../types';

export type ScreenshotResult = {
  base64Png: string;
};

export const takeScreenshotTool: ToolDefinition<{}, ScreenshotResult> = {
  name: 'os_take_screenshot',
  description: 'Capture a screenshot of the primary screen and return it as base64 PNG.',
  title: 'Take Screenshot',
  category: 'OS Control',
  keywords: ['screenshot', 'screen', 'capture'],
  requiresArgs: false,
  timeoutMs: 10_000,
  execute: async () => {
    const base64 = await invoke<string>('take_screenshot_base64');
    return { base64Png: base64 };
  }
};


