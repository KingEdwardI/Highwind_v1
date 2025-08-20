import type { ToolDefinition } from '../../tools/types';
type Args = {
    locale?: string;
    timeZone?: string;
};
export declare const getTimeTool: ToolDefinition<Args, {
    iso: string;
    formatted: string;
}>;
export {};
//# sourceMappingURL=getTime.d.ts.map