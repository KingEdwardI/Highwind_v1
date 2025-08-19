import { registerTools } from './registry';
import { getTimeTool } from './builtins/getTime';
import { addTool } from './builtins/add';
import { sayTool } from './builtins/say';
import type { RegisteredTool } from './types';
import { takeScreenshotTool } from './os/screenshot';
import { clickAtTool } from './os/mouse';
import { clickSpotifyIconTool } from './os/findAndClickSpotify';
import { clickWithVisionTool } from './os/clickWithVision';

export const registerBuiltinTools = () => {
  registerTools([
    getTimeTool as RegisteredTool,
    addTool as RegisteredTool,
    sayTool as RegisteredTool,
    takeScreenshotTool as RegisteredTool,
    clickAtTool as RegisteredTool,
    clickSpotifyIconTool as RegisteredTool,
    clickWithVisionTool as RegisteredTool,
  ]);
};


