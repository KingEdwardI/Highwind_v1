import type { RegisteredTool } from './types';

const toolRegistry = new Map<string, RegisteredTool>();

export const registerTool = (tool: RegisteredTool) => {
  toolRegistry.set(tool.name, tool);
};

export const getTool = (name: string): RegisteredTool | undefined => {
  return toolRegistry.get(name);
};

export const listTools = (): string[] => {
  return Array.from(toolRegistry.keys()).sort();
};

export const registerTools = (tools: RegisteredTool[]) => {
  for (const tool of tools) registerTool(tool);
};

export const listToolDefs = (): RegisteredTool[] => {
  return Array.from(toolRegistry.values());
};

// For testing purposes only
export const clearRegistry = () => {
  toolRegistry.clear();
};


