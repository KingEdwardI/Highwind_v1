import { registerTools } from './registry';
import { getTimeTool } from './builtins/getTime';
import { addTool } from './builtins/add';
import { sayTool } from './builtins/say';

export const registerBuiltinTools = () => {
  registerTools([getTimeTool as any, addTool as any, sayTool as any]);
};


