import { z } from 'zod';
import type { ToolDefinition } from '../types';
// TODO: This will need to be provided by the app via dependency injection

const argsSchema = z.object({
  name: z.string().min(1, 'Tool name is required'),
  arguments: z.unknown().optional(),
});

export const mcpCallTool: ToolDefinition<
  z.infer<typeof argsSchema>,
  unknown
> = {
  name: 'mcp.call',
  description: 'Call a tool via the MCP gateway by providing its name and arguments.',
  argsSchema,
  sideEffects: false,
  async execute(_args) {
    // TODO: This tool needs to be wired up by the app since it depends on the MCP server instance
    throw new Error('mcp.call tool not available - needs to be registered by the app');
  },
};


