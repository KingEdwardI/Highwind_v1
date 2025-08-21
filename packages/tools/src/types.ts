import type { ZodType } from 'zod';

export type ToolContext = {
  signal: AbortSignal;
  now?: () => Date;
};

export type ToolDefinition<Args = unknown, Result = unknown> = {
  name: string;
  description: string;
  execute: (args: Args, ctx: ToolContext) => Promise<Result>;
  // Prefer schema-based validation; keep validateArgs for back-compat
  argsSchema?: ZodType<Args>;
  resultSchema?: ZodType<Result>;
  validateArgs?: (args: unknown) => asserts args is Args;
  timeoutMs?: number;
  // Optional UI metadata
  title?: string;
  category?: string;
  keywords?: string[];
  aliases?: string[];
  requiresArgs?: boolean;
  // Conversation flow metadata
  autoContinue?: boolean | 'auto' | 'never'; // auto = decide based on result
  conversationRole?: 'terminal' | 'intermediate' | 'informational'; // hint for auto-continue
  // Security & permissions
  scopes?: string[]; // e.g., ['fs:read', 'network:*', 'system:exec']
  sideEffects?: boolean; // true if tool modifies state, false if read-only
};

export type RegisteredTool = ToolDefinition<unknown, unknown>;


