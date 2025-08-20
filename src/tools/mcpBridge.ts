/**
 * MCP Bridge - Connects your app's tool execution to MCP server
 * This replaces executeToolByName with MCP-based execution while maintaining
 * the same interface for your existing Redux flow.
 */

import { createMcpServer } from '../adapters/mcp-server/src/index';
import { registerBuiltinTools } from './registerBuiltins';
import { listToolDefs, getTool } from './registry';
import type { ToolExecutionResult } from './executor';
import type { ToolContext } from './types';
import type { RootState } from '../store';

// Initialize the MCP server instance (singleton)
let mcpServerInstance: ReturnType<typeof createMcpServer> | null = null;

const getMcpServer = () => {
  if (!mcpServerInstance) {
    // Ensure builtin tools are registered
    registerBuiltinTools();

    mcpServerInstance = createMcpServer({
      registry: {
        listTools: listToolDefs,
        getTool: (name: string) => {
          const tool = getTool(name);
          if (!tool) return undefined;
          
          return {
            execute: (args: any, ctx: any) => tool.execute(args, ctx),
            argsSchema: tool.argsSchema,
            resultSchema: tool.resultSchema,
          };
        },
      },
      permissions: {
        check: async (req) => {
          // This will be set by the app's permission system
          if (globalPermissionHandler) {
            return await globalPermissionHandler(req.toolName, req.scopes);
          }
          
          // Default: deny unknown permissions
          return {
            allow: false,
            reason: 'No permission handler configured',
          };
        },
      },
      onLog: (level, message, meta) => {
        // Forward to your app's logging system
        console.log(`[MCP ${level.toUpperCase()}] ${message}`, meta || '');
      },
    });
  }
  return mcpServerInstance;
};

// Global permission handler (set by the app)
let globalPermissionHandler: ((toolName: string, scopes: string[]) => Promise<{
  allow: boolean;
  remember?: boolean;
  reason?: string;
}>) | null = null;

export const setMcpPermissionHandler = (handler: typeof globalPermissionHandler) => {
  globalPermissionHandler = handler;
};

/**
 * MCP-based tool execution that maintains the same interface as executeToolByName
 * This is a drop-in replacement for your existing tool executor
 */
export const executeToolViaMcp = async (
  name: string, 
  args: unknown, 
  _ctx: ToolContext,
  _conversationId: string,
  _getState: () => RootState,
  onPermissionRequest?: (toolName: string) => Promise<boolean>
): Promise<ToolExecutionResult> => {
  const start = Date.now();
  
  try {
    const server = getMcpServer();
    await server.init();

    // Set up permission handling for this execution
    if (onPermissionRequest) {
      setMcpPermissionHandler(async (toolName, _scopes) => {
        const granted = await onPermissionRequest(toolName);
        return {
          allow: granted,
          remember: false, // Let the app handle remembering
          reason: granted ? 'User approved' : 'User denied',
        };
      });
    }

    // Execute via MCP server
    const response = await server.handleRequest({
      jsonrpc: '2.0',
      id: `exec-${Date.now()}`,
      method: 'tools/call',
      params: {
        name,
        arguments: args,
      },
    });

    const durationMs = Date.now() - start;

    if (response.error) {
      return {
        ok: false,
        name,
        args,
        error: {
          message: response.error.message,
          details: response.error.data,
        },
        durationMs,
      };
    }

    return {
      ok: true,
      name,
      args,
      result: response.result,
      durationMs,
    };

  } catch (error) {
    const message = error instanceof Error ? error.message : 'MCP execution failed';
    const details = error instanceof Error ? { name: error.name, stack: error.stack } : error;
    
    return {
      ok: false,
      name,
      args,
      error: { message, details },
      durationMs: Date.now() - start,
    };
  }
};

/**
 * Initialize MCP server for external access (Claude Desktop, HTTP API, etc.)
 */
export const initMcpServerForExternalAccess = async () => {
  const server = getMcpServer();
  await server.init();
  return server;
};

/**
 * Get the MCP server instance for external use
 */
export const getMcpServerInstance = () => {
  return getMcpServer();
};
