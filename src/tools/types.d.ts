import type { ZodType } from 'zod';
export type ToolContext = {
    signal: AbortSignal;
    now: () => Date;
};
export type ToolDefinition<Args = unknown, Result = unknown> = {
    name: string;
    description: string;
    execute: (args: Args, ctx: ToolContext) => Promise<Result>;
    argsSchema?: ZodType<Args>;
    resultSchema?: ZodType<Result>;
    validateArgs?: (args: unknown) => asserts args is Args;
    timeoutMs?: number;
    title?: string;
    category?: string;
    keywords?: string[];
    aliases?: string[];
    requiresArgs?: boolean;
    autoContinue?: boolean | 'auto' | 'never';
    conversationRole?: 'terminal' | 'intermediate' | 'informational';
    scopes?: string[];
    sideEffects?: boolean;
};
export type RegisteredTool = ToolDefinition<unknown, unknown>;
//# sourceMappingURL=types.d.ts.map