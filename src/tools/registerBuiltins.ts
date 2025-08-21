import { registerTools, type RegisteredTool } from '@highwind/tools';
import {
  getTimeTool,
  addTool,
  echoTool,
  listDirTool,
  // clipboardWriteTool,
  // openTool,
  mcpCallTool,
  readFileTool
} from './builtins';

export const registerBuiltinTools = () => {
  registerTools([
    getTimeTool as RegisteredTool,
    addTool as RegisteredTool,
    echoTool as RegisteredTool,
    listDirTool as RegisteredTool,
    mcpCallTool as RegisteredTool,
    readFileTool as RegisteredTool,
    // clipboardWriteTool as RegisteredTool,
    // openTool as RegisteredTool,
  ]);
};


