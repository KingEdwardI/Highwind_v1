import type { RegisteredTool } from './types';
export declare const registerTool: (tool: RegisteredTool) => void;
export declare const getTool: (name: string) => RegisteredTool | undefined;
export declare const listTools: () => string[];
export declare const registerTools: (tools: RegisteredTool[]) => void;
export declare const listToolDefs: () => RegisteredTool[];
export declare const clearRegistry: () => void;
//# sourceMappingURL=registry.d.ts.map