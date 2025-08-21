import type { z } from 'zod';

// JSON-RPC types
export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number;
  result?: unknown;
  error?: JsonRpcError;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcNotification {
  jsonrpc: '2.0';
  method: string;
  params?: unknown;
}

// MCP-specific types
export interface ToolsListRequest extends JsonRpcRequest {
  method: 'tools/list';
}

export interface ToolsCallRequest extends JsonRpcRequest {
  method: 'tools/call';
  params: {
    name: string;
    arguments: unknown;
    stream?: boolean;
  };
}

export interface ToolInfo {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  scopes: string[];
  sideEffects: boolean;
}

export interface ToolsListResponse extends JsonRpcResponse {
  result: {
    tools: ToolInfo[];
  };
}

export interface ToolsCallResponse extends JsonRpcResponse {
  result: unknown;
}

export interface ToolStreamNotification extends JsonRpcNotification {
  method: 'tools/stream';
  params: {
    runId: string;
    chunk: unknown;
    index: number;
  };
}

// Permission types
export type PermissionDecision = 'allow' | 'deny';
export interface PermissionQuery {
  toolName: string;
  reason?: string;
  conversationId?: string;
  // optional: tool metadata/scopes if you have them
  metadata?: Record<string, unknown>;
}
export type PermissionBridge = (q: PermissionQuery) => Promise<PermissionDecision>;

// Legacy types for backward compatibility during transition
export interface PermissionRequest {
  toolName: string;
  scopes: string[];
  runId: string;
}

// Server config
export interface McpServerConfig {
  registry: {
    listTools: () => Array<{
      name: string;
      description: string;
      argsSchema?: z.ZodType;
      resultSchema?: z.ZodType;
      scopes?: string[];
      sideEffects?: boolean;
    }>;
    getTool: (name: string) => {
      execute: (args: unknown, ctx: { signal: AbortSignal; now?: () => Date }) => Promise<unknown>;
      argsSchema?: z.ZodType;
      resultSchema?: z.ZodType;
    } | undefined;
  };
  permissionBridge?: PermissionBridge;
  onLog?: (level: string, message: string, meta?: unknown) => void;
}
