import { registerTools } from './registry';
import { getTimeTool } from './builtins/getTime';
import { addTool } from './builtins/add';
import { echoTool } from './builtins/echo';
import type { RegisteredTool } from './types';

export const registerBuiltinTools = () => {
  registerTools([
    getTimeTool as RegisteredTool,
    addTool as RegisteredTool,
    echoTool as RegisteredTool,
  ]);
};


