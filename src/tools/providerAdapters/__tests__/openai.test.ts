import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';
import { toOpenAITool, listOpenAITools } from '../openai';
import { listToolDefs } from '../../registry';
import type { RegisteredTool } from '../../types';

// Mock the registry
vi.mock('../../registry', () => ({
  listToolDefs: vi.fn()
}));

// Mock zod-to-json-schema
vi.mock('zod-to-json-schema', () => ({
  default: vi.fn()
}));

describe('tools providerAdapters openai', () => {
  let mockTool: RegisteredTool;
  let mockToolWithSchema: RegisteredTool;

  beforeEach(() => {
    vi.clearAllMocks();

    mockTool = {
      name: 'test_tool',
      description: 'A test tool for testing',
      parameters: {
        type: 'object',
        properties: {
          input: { type: 'string' }
        }
      },
      execute: vi.fn()
    };

    mockToolWithSchema = {
      name: 'schema_tool',
      description: 'A tool with Zod schema',
      parameters: {
        type: 'object',
        properties: {
          value: { type: 'number' }
        }
      },
      argsSchema: z.object({
        value: z.number()
      }),
      execute: vi.fn()
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('toOpenAITool', () => {
    it('converts tool without Zod schema to OpenAI function tool', () => {
      const tool = toOpenAITool(mockTool);

      expect(tool).toEqual({
        type: 'function',
        function: {
          name: 'test_tool',
          description: 'A test tool for testing',
          parameters: { type: 'object', properties: {} }
        }
      });
    });

    it('converts tool with Zod schema to OpenAI function tool', async () => {
      const { default: zodToJsonSchema } = await import('zod-to-json-schema');
      (zodToJsonSchema as any).mockReturnValue({
        type: 'object',
        properties: {
          value: { type: 'number' }
        }
      });

      const tool = toOpenAITool(mockToolWithSchema);

      expect(tool).toEqual({
        type: 'function',
        function: {
          name: 'schema_tool',
          description: 'A tool with Zod schema',
          parameters: {
            type: 'object',
            properties: {
              value: { type: 'number' }
            }
          }
        }
      });

      expect(zodToJsonSchema).toHaveBeenCalledWith(mockToolWithSchema.argsSchema, 'schema_tool');
    });

    it('handles tool with minimal properties', () => {
      const minimalTool: RegisteredTool = {
        name: 'minimal',
        description: 'Minimal tool',
        parameters: {},
        execute: vi.fn()
      };

      const tool = toOpenAITool(minimalTool);

      expect(tool).toEqual({
        type: 'function',
        function: {
          name: 'minimal',
          description: 'Minimal tool',
          parameters: { type: 'object', properties: {} }
        }
      });
    });

    it('preserves tool name and description exactly', () => {
      const toolWithSpecialChars: RegisteredTool = {
        name: 'tool_with-special.chars',
        description: 'A tool with "quotes" and special chars: @#$%',
        parameters: {},
        execute: vi.fn()
      };

      const tool = toOpenAITool(toolWithSpecialChars);

      expect(tool.function.name).toBe('tool_with-special.chars');
      expect(tool.function.description).toBe('A tool with "quotes" and special chars: @#$%');
      expect(tool.type).toBe('function');
    });

    it('handles tool without description', () => {
      const toolWithoutDesc: RegisteredTool = {
        name: 'no_desc_tool',
        description: '',
        parameters: {},
        execute: vi.fn()
      };

      const tool = toOpenAITool(toolWithoutDesc);

      expect(tool.function.description).toBe('');
    });
  });

  describe('listOpenAITools', () => {
    it('returns empty array when no tools registered', () => {
      (listToolDefs as any).mockReturnValue([]);

      const tools = listOpenAITools();

      expect(tools).toEqual([]);
      expect(listToolDefs).toHaveBeenCalled();
    });

    it('converts all registered tools to OpenAI function tools', () => {
      (listToolDefs as any).mockReturnValue([mockTool, mockToolWithSchema]);

      const tools = listOpenAITools();

      expect(tools).toHaveLength(2);
      expect(tools[0]).toMatchObject({
        type: 'function',
        function: {
          name: 'test_tool',
          description: 'A test tool for testing'
        }
      });
      expect(tools[1]).toMatchObject({
        type: 'function',
        function: {
          name: 'schema_tool',
          description: 'A tool with Zod schema'
        }
      });
      expect(listToolDefs).toHaveBeenCalled();
    });

    it('handles tools with various parameter schemas', () => {
      const complexTool: RegisteredTool = {
        name: 'complex_tool',
        description: 'Complex tool with nested parameters',
        parameters: {
          type: 'object',
          properties: {
            config: {
              type: 'object',
              properties: {
                timeout: { type: 'number' },
                retries: { type: 'integer' }
              }
            },
            items: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        },
        execute: vi.fn()
      };

      (listToolDefs as any).mockReturnValue([complexTool]);

      const tools = listOpenAITools();

      expect(tools).toHaveLength(1);
      expect(tools[0].function.name).toBe('complex_tool');
      expect(tools[0].function.parameters).toEqual({ type: 'object', properties: {} }); // No Zod schema
      expect(tools[0].type).toBe('function');
    });

    it('maintains consistent OpenAI function tool structure', () => {
      const multipleTools: RegisteredTool[] = [
        {
          name: 'tool1',
          description: 'First tool',
          parameters: { type: 'object', properties: {} },
          execute: vi.fn()
        },
        {
          name: 'tool2',
          description: 'Second tool',
          parameters: { type: 'object', properties: {} },
          execute: vi.fn()
        }
      ];

      (listToolDefs as any).mockReturnValue(multipleTools);

      const tools = listOpenAITools();

      expect(tools).toHaveLength(2);
      tools.forEach(tool => {
        expect(tool).toHaveProperty('type', 'function');
        expect(tool).toHaveProperty('function');
        expect(tool.function).toHaveProperty('name');
        expect(tool.function).toHaveProperty('description');
        expect(tool.function).toHaveProperty('parameters');
        expect(typeof tool.function.name).toBe('string');
        expect(typeof tool.function.description).toBe('string');
        expect(typeof tool.function.parameters).toBe('object');
      });
    });
  });
});
