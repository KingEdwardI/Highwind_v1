const toolRegistry = new Map();
export const registerTool = (tool) => {
    toolRegistry.set(tool.name, tool);
};
export const getTool = (name) => {
    return toolRegistry.get(name);
};
export const listTools = () => {
    return Array.from(toolRegistry.keys()).sort();
};
export const registerTools = (tools) => {
    for (const tool of tools)
        registerTool(tool);
};
export const listToolDefs = () => {
    return Array.from(toolRegistry.values());
};
// For testing purposes only
export const clearRegistry = () => {
    toolRegistry.clear();
};
//# sourceMappingURL=registry.js.map