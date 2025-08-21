import { z } from 'zod';
import type { ToolDefinition } from '../types';
import { getMcpServerInstance } from '../mcpBridge';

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
  async execute(args) {
    const server = getMcpServerInstance();
    await server.init();

    const response = await server.handleRequest({
      jsonrpc: '2.0',
      id: `mcp-${Date.now()}`,
      method: 'tools/call',
      params: {
        name: args.name,
        arguments: args.arguments ?? {},
      },
    } as any);

    if ((response as any).error) {
      const err = (response as any).error;
      throw new Error(`MCP call failed: ${err.message || 'Unknown error'}`);
    }

    return (response as any).result;
  },
};


