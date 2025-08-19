import { z } from 'zod';
import zodToJsonSchema from 'zod-to-json-schema';
import { listToolDefs } from '../registry';
import type { RegisteredTool } from '../types';

export type OllamaToolSpec = {
  name: string;
  description: string;
  parameters: unknown; // JSON Schema
};

export type OllamaModelCapability = {
  model: string;
  capability: 'tool-use-optimized' | 'good-when-prompted' | 'unknown';
  notes?: string;
};

export const toOllamaToolSpec = (tool: RegisteredTool): OllamaToolSpec => ({
  name: tool.name,
  description: tool.description,
  parameters: tool.argsSchema
    ? zodToJsonSchema(tool.argsSchema as z.ZodTypeAny, tool.name)
    : { type: 'object', properties: {} },
});

export const listOllamaToolSpecs = (): OllamaToolSpec[] => listToolDefs().map(toOllamaToolSpec);

// Generate a conservative system prompt instructing models to emit XML tool calls that our parser supports
export const buildOllamaToolingSystemPrompt = (tools: RegisteredTool[] = listToolDefs()): string => {
  const specs = tools.map(toOllamaToolSpec);
  const catalog = specs
    .map((t) => {
      const schemaJson = JSON.stringify(t.parameters, null, 2);
      return [
        `Tool: ${t.name}`,
        `Description: ${t.description}`,
        `Parameters (JSON Schema):`,
        schemaJson,
      ].join('\n');
    })
    .join('\n\n');

  return [
    'You can use available tools to complete tasks.',
    'When a tool is required, use this format:',
    '@@CALL|tool_name|arguments',
    '',
    'Examples:',
    '@@CALL|get_time|{"locale":"en-US"}',
    '@@CALL|get_time|',
    '@@CALL|add|{"a":2,"b":3}',
    '@@CALL|echo|Hello world',
    '',
    'The tool call should be on its own line.',
    'Arguments can be JSON objects, simple values, or omitted entirely.',
    '',
    'Available tools:',
    catalog,
  ].join('\n');
};

// Curated, best-effort list of models in Ollama that tend to follow tool-use prompts well.
// Note: Ollama itself does not provide native tool-calling; these are guidance flags only.
export const suggestedOllamaToolModels: OllamaModelCapability[] = [
  { model: 'functionary-small:latest', capability: 'tool-use-optimized', notes: 'Function calling optimized fine-tune.' },
  { model: 'functionary:latest', capability: 'tool-use-optimized', notes: 'Function calling optimized fine-tune.' },
  { model: 'qwen2.5:7b', capability: 'good-when-prompted', notes: 'Generally follows structured tool-call prompts.' },
  { model: 'qwen2.5:14b', capability: 'good-when-prompted' },
  { model: 'llama3.1:8b', capability: 'good-when-prompted' },
  { model: 'llama3.1:70b', capability: 'good-when-prompted' },
];


