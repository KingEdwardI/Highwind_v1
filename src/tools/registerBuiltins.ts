import { registerTools, type RegisteredTool } from '@highwind/tools';
import {
  getTimeTool,
  addTool,
  echoTool,
  // clipboardWriteTool,
  // openTool,
  mcpCallTool
} from './builtins';

export const registerBuiltinTools = () => {
  registerTools([
    getTimeTool as RegisteredTool,
    addTool as RegisteredTool,
    echoTool as RegisteredTool,
    mcpCallTool as RegisteredTool,
    // clipboardWriteTool as RegisteredTool,
    // openTool as RegisteredTool,
  ]);
};


