import { registerTools } from './registry';
import { getTimeTool } from './builtins/getTime';
import { addTool } from './builtins/add';
import { sayTool } from './builtins/say';
import type { RegisteredTool } from './types';

export const registerBuiltinTools = () => {
  registerTools([getTimeTool as RegisteredTool, addTool as RegisteredTool, sayTool as RegisteredTool]);
};


