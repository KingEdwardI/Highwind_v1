/**
 * Universal tool prompting system for all model providers
 * Creates system prompts that inform models about available tools
 */

import { listToolDefs } from '../registry';
import type { RegisteredTool } from '../types';
import type { DevProfile } from '../../store/devSlice';
import { zodToJsonSchemaObject } from '../../adapters/mcp-server/src/schema-converter';

export type ToolPromptFormat = 'xml' | 'json' | 'natural';

export interface ToolPromptOptions {
  devProfile?: DevProfile;
  includeAnnotations?: boolean;
  includeTokenCount?: boolean;
}

/**
 * Build a system prompt that tells models about available tools
 */
export const buildUniversalToolPrompt = (
  format: ToolPromptFormat = 'xml',
  tools: RegisteredTool[] = listToolDefs(),
  options: ToolPromptOptions = {}
): string => {
  if (tools.length === 0) return '';

  const { devProfile, includeAnnotations = false, includeTokenCount = false } = options;

  const toolDescriptions = tools.map(tool => {
    const schema = tool.argsSchema ? zodToJsonSchemaObject(tool.argsSchema) : { type: 'object' };
    
    // Build tool annotations if requested
    const annotations: string[] = [];
    if (includeAnnotations && devProfile) {
      const permission = devProfile.permissions[tool.name] ?? devProfile.defaults.permission;
      const timeoutMs = Math.min(tool.timeoutMs ?? 10_000, devProfile.defaults.timeoutMs);
      
      annotations.push(`permission=${permission}`);
      if (tool.sideEffects) annotations.push('sideEffects=true');
      annotations.push(`timeout≤${timeoutMs}ms`);
      
      if (permission === 'ask') annotations.push('Requires permission');
    }
    
    const flagsLine = annotations.length > 0 ? `Flags: ${annotations.join(', ')}` : '';
    
    switch (format) {
      case 'xml':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`,
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          ...(flagsLine ? [flagsLine] : []),
          `Usage: <call tool="${tool.name}">{"param": "value"}</call>`,
        ].join('\n');
        
      case 'json':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`, 
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          ...(flagsLine ? [flagsLine] : []),
          `Usage: {"function": "${tool.name}", "arguments": {"param": "value"}}`,
        ].join('\n');
        
      case 'natural':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`,
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          ...(flagsLine ? [flagsLine] : []),
          `Usage: Call ${tool.name} with the required parameters`,
        ].join('\n');
    }
  }).join('\n\n');

  const instructions = {
    xml: [
      'You have access to the following tools. When you need to use a tool, format your call as:',
      '<call tool="tool_name">{"param": "value"}</call>',
      '',
      'MCP Gateway: You can also use the MCP gateway to call any tool by name:',
      '<call tool="mcp.call">{"name":"tool_name","arguments": {"param":"value"}}</call>',
      '',
      'Examples:',
      '<call tool="get_time">{}</call>',
      '<call tool="get_time">{"timeZone": "America/New_York"}</call>',
      '<call tool="mcp.call">{"name":"get_time","arguments": {}}</call>',
      '',
      'Available tools:',
    ],
    json: [
      'You have access to the following tools. When you need to use a tool, format your call as:',
      '{"function": "tool_name", "arguments": {"param": "value"}}',
      '',
      'MCP Gateway: You can also use the MCP gateway to call any tool by name:',
      '{"function":"mcp.call","arguments":{"name":"tool_name","arguments": {"param":"value"}}}',
      '',
      'Examples:',
      '{"function": "get_time", "arguments": {}}',
      '{"function": "get_time", "arguments": {"timeZone": "America/New_York"}}',
      '{"function": "mcp.call", "arguments": {"name":"get_time", "arguments": {}}}',
      '',
      'Available tools:',
    ],
    natural: [
      'You have access to the following tools. Use them when appropriate to help the user.',
      'You can request a tool directly by name, or via the MCP gateway ("mcp.call") by specifying {name, arguments}.',
      'Examples: get_time with no arguments; or mcp.call(name: "get_time", arguments: {}).',
      '',
      'Available tools:',
    ],
  };

  const fullPrompt = [...instructions[format], toolDescriptions].join('\n');
  
  // Add token count if requested (rough estimate: 1 token ≈ 4 chars)
  if (includeTokenCount) {
    const tokenEstimate = Math.ceil(fullPrompt.length / 4);
    return fullPrompt + `\n\n<!-- Token estimate: ~${tokenEstimate} tokens -->`;
  }
  
  return fullPrompt;
};

/**
 * Get the best prompt format for a given model
 */
export const getOptimalPromptFormat = (modelName: string): ToolPromptFormat => {
  const name = modelName.toLowerCase();
  
  // Claude models excel with natural language instructions
  if (name.includes('claude') || name.includes('anthropic')) {
    return 'natural';
  }
  
  // GPT models work well with both XML and JSON
  if (name.includes('gpt') || name.includes('openai')) {
    return 'xml'; // XML is more reliable than function calling
  }
  
  // Ollama models generally work better with XML
  return 'xml';
};
