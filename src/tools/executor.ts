// Back-compat shim; prefer direct MCP usage everywhere else.
import { executeToolViaMcp } from './mcpBridge';

export type ToolExecutionResult = {
  ok: true;
  name: string;
  args: unknown;
  result: unknown;
  durationMs: number;
} | {
  ok: false;
  name: string;
  args: unknown;
  error: { message: string; details?: unknown };
  durationMs: number;
};

export const executeToolByName = async (
  name: string, 
  args: unknown, 
  _ctx: unknown, // legacy context, ignored
  conversationId: string,
  _getState?: unknown, // legacy getState, ignored
  _onPermissionRequest?: unknown // legacy callback, ignored
): Promise<ToolExecutionResult> => {
  // Delegate to MCP-based execution
  return executeToolViaMcp(name, args, { conversationId });
};

// Legacy helper functions removed - all logic now handled by MCP server
// Dev profile checking, allowlist validation, timeouts, etc. are now part of the MCP execution pipeline


