import { registerTools } from './registry';
import { getTimeTool } from './builtins/getTime';
import { addTool } from './builtins/add';
import { echoTool } from './builtins/echo';
export const registerBuiltinTools = () => {
    registerTools([
        getTimeTool,
        addTool,
        echoTool,
    ]);
};
//# sourceMappingURL=registerBuiltins.js.map