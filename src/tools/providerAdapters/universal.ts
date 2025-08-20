/**
 * Universal tool prompting system for all model providers
 * Creates system prompts that inform models about available tools
 */

import { listToolDefs } from '../registry';
import type { RegisteredTool } from '../types';
import { zodToJsonSchemaObject } from '../../adapters/mcp-server/src/schema-converter';

export type ToolPromptFormat = 'xml' | 'json' | 'natural';

/**
 * Build a system prompt that tells models about available tools
 */
export const buildUniversalToolPrompt = (
  format: ToolPromptFormat = 'xml',
  tools: RegisteredTool[] = listToolDefs()
): string => {
  if (tools.length === 0) return '';

  const toolDescriptions = tools.map(tool => {
    const schema = tool.argsSchema ? zodToJsonSchemaObject(tool.argsSchema) : { type: 'object' };
    
    switch (format) {
      case 'xml':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`,
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          `Usage: <call tool="${tool.name}">{"param": "value"}</call>`,
        ].join('\n');
        
      case 'json':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`, 
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          `Usage: {"function": "${tool.name}", "arguments": {"param": "value"}}`,
        ].join('\n');
        
      case 'natural':
        return [
          `Tool: ${tool.name}`,
          `Description: ${tool.description}`,
          `Parameters: ${JSON.stringify(schema, null, 2)}`,
          `Usage: Call ${tool.name} with the required parameters`,
        ].join('\n');
    }
  }).join('\n\n');

  const instructions = {
    xml: [
      'You have access to the following tools. When you need to use a tool, format your call as:',
      '<call tool="tool_name">{"param": "value"}</call>',
      '',
      'Examples:',
      '<call tool="get_time">{}</call>',
      '<call tool="get_time">{"timeZone": "America/New_York"}</call>',
      '',
      'Available tools:',
    ],
    json: [
      'You have access to the following tools. When you need to use a tool, format your call as:',
      '{"function": "tool_name", "arguments": {"param": "value"}}',
      '',
      'Examples:',
      '{"function": "get_time", "arguments": {}}',
      '{"function": "get_time", "arguments": {"timeZone": "America/New_York"}}',
      '',
      'Available tools:',
    ],
    natural: [
      'You have access to the following tools. Use them when appropriate to help the user.',
      'Simply mention that you need to use a tool and I will execute it for you.',
      '',
      'Available tools:',
    ],
  };

  return [...instructions[format], toolDescriptions].join('\n');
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
