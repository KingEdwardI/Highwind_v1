export type ToolContext = {
  signal: AbortSignal;
  now: () => Date;
};

export type ToolDefinition<Args = unknown, Result = unknown> = {
  name: string;
  description: string;
  execute: (args: Args, ctx: ToolContext) => Promise<Result>;
  validateArgs?: (args: unknown) => asserts args is Args;
  timeoutMs?: number;
  // Optional UI metadata
  title?: string;
  category?: string;
  keywords?: string[];
  aliases?: string[];
  requiresArgs?: boolean;
};

export type RegisteredTool = ToolDefinition<unknown, unknown>;


