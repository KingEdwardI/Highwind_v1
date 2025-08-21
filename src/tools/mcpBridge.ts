/**
 * MCP Bridge - Connects your app's tool execution to MCP server
 * This replaces executeToolByName with MCP-based execution while maintaining
 * the same interface for your existing Redux flow.
 */

import { createMcpServer, type PermissionBridge, type PermissionQuery } from '@highwind/mcp-server';
import { listToolDefs, getTool } from '@highwind/tools';
import { registerBuiltinTools } from './registerBuiltins';
import { getOriginalToolName } from './providerAdapters/openai';
import type { ToolExecutionResult } from './executor';
import { store } from '../store';
import { setGlobalDecision, setConversationDecision, selectDecision, persistGlobalPermissions } from '../store/permissionSlice';
import { promptPermission } from '../components/PermissionDialogController';

// Initialize the MCP server instance (singleton)
let mcpServerInstance: ReturnType<typeof createMcpServer> | null = null;

// Permission bridge implementation using the new permission slice
const permissionBridge: PermissionBridge = async (query: PermissionQuery) => {
  const { toolName } = query;
  const conversationId = currentConversationId; // Use the current context
  
  // Check if we already have a stored decision
  const state = store.getState();
  const storedDecision = selectDecision(state, conversationId, toolName);
  if (storedDecision) {
    return storedDecision;
  }

  // Show permission dialog
  const { decision, rememberGlobal, rememberConversation } = await promptPermission(query);

  // Store decisions if requested
  if (rememberGlobal) {
    store.dispatch(setGlobalDecision({ tool: toolName, decision }));
    persistGlobalPermissions(store.getState().permissions);
  }
  
  if (rememberConversation && conversationId) {
    store.dispatch(setConversationDecision({ 
      conversationId, 
      tool: toolName, 
      decision 
    }));
  }

  return decision;
};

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
      permissionBridge,
      onLog: (level, message, meta) => {
        // Forward to your app's logging system
        console.log(`[MCP ${level.toUpperCase()}] ${message}`, meta || '');
      },
    });
    // Signal to UI that MCP server is constructed
    (window as any).__MCP_READY__ = true;
  }
  return mcpServerInstance;
};

// Context to pass conversationId to permission bridge
let currentConversationId: string | undefined = undefined;

/**
 * MCP-based tool execution that maintains the same interface as executeToolByName
 * This is a drop-in replacement for your existing tool executor
 */
export const executeToolViaMcp = async (
  name: string, 
  args: unknown, 
  ctx?: { conversationId?: string; signal?: AbortSignal }
): Promise<ToolExecutionResult> => {
  const start = Date.now();
  
  try {
    // Check if already aborted before starting
    if (ctx?.signal?.aborted) {
      throw new Error('Tool execution aborted before starting');
    }

    const server = getMcpServer();
    await server.init();

    // Set conversation context for permission bridge
    currentConversationId = ctx?.conversationId;

    // Convert OpenAI sanitized name back to original name (e.g., porygon_fs_readFile -> porygon.fs.readFile)
    const originalName = getOriginalToolName(name);
    
    // Use the original name if we found a mapping, otherwise use the provided name as-is
    const resolvedName = originalName !== name ? originalName : name;
    
    // Debug logging for name resolution
    if (process.env.NODE_ENV === 'development' && originalName !== name) {
      console.log(`🔧 Tool name resolution: "${name}" → "${resolvedName}"`);
    } else if (process.env.NODE_ENV === 'development') {
      console.log(`🔧 Tool name unchanged: "${name}"`);
    }

    // Create a promise that rejects if aborted
    const abortPromise = ctx?.signal ? new Promise<never>((_, reject) => {
      const abortHandler = () => {
        reject(new Error('Tool execution aborted'));
      };
      ctx.signal!.addEventListener('abort', abortHandler);
      
      // Clean up listener if execution completes first
      return () => ctx.signal!.removeEventListener('abort', abortHandler);
    }) : null;

    // Execute via MCP server, racing with abort signal if provided
    const executionPromise = server.handleRequest({
      jsonrpc: '2.0',
      id: `exec-${Date.now()}`,
      method: 'tools/call',
      params: {
        name: resolvedName,
        arguments: args,
      },
    });

    const response = abortPromise 
      ? await Promise.race([executionPromise, abortPromise])
      : await executionPromise;

    const durationMs = Date.now() - start;

    if (response.error) {
      return {
        ok: false,
        name: resolvedName,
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
      name: resolvedName,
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
  } finally {
    // Clear conversation context
    currentConversationId = undefined;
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
