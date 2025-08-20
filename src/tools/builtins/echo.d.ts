import type { ToolDefinition } from '../../tools/types';
type Args = {
    text: string;
} | string;
export declare const echoTool: ToolDefinition<Args, {
    echoed: string;
}>;
export {};
//# sourceMappingURL=echo.d.ts.map