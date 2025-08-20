import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';
import { toOllamaToolSpec, listOllamaToolSpecs, buildOllamaToolingSystemPrompt, suggestedOllamaToolModels } from '../ollama';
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

describe('tools providerAdapters ollama', () => {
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

  describe('toOllamaToolSpec', () => {
    it('converts tool without Zod schema to Ollama spec', () => {
      const spec = toOllamaToolSpec(mockTool);

      expect(spec).toEqual({
        name: 'test_tool',
        description: 'A test tool for testing',
        parameters: { type: 'object', properties: {} }
      });
    });

    it('converts tool with Zod schema to Ollama spec', async () => {
      const { default: zodToJsonSchema } = await import('zod-to-json-schema');
      (zodToJsonSchema as any).mockReturnValue({
        type: 'object',
        properties: {
          value: { type: 'number' }
        }
      });

      const spec = toOllamaToolSpec(mockToolWithSchema);

      expect(spec).toEqual({
        name: 'schema_tool',
        description: 'A tool with Zod schema',
        parameters: {
          type: 'object',
          properties: {
            value: { type: 'number' }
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

      const spec = toOllamaToolSpec(minimalTool);

      expect(spec).toEqual({
        name: 'minimal',
        description: 'Minimal tool',
        parameters: { type: 'object', properties: {} }
      });
    });

    it('preserves tool name and description exactly', () => {
      const toolWithSpecialChars: RegisteredTool = {
        name: 'tool_with-special.chars',
        description: 'A tool with "quotes" and special chars: @#$%',
        parameters: {},
        execute: vi.fn()
      };

      const spec = toOllamaToolSpec(toolWithSpecialChars);

      expect(spec.name).toBe('tool_with-special.chars');
      expect(spec.description).toBe('A tool with "quotes" and special chars: @#$%');
    });
  });

  describe('listOllamaToolSpecs', () => {
    it('returns empty array when no tools registered', () => {
      (listToolDefs as any).mockReturnValue([]);

      const specs = listOllamaToolSpecs();

      expect(specs).toEqual([]);
      expect(listToolDefs).toHaveBeenCalled();
    });

    it('converts all registered tools to Ollama specs', () => {
      (listToolDefs as any).mockReturnValue([mockTool, mockToolWithSchema]);

      const specs = listOllamaToolSpecs();

      expect(specs).toHaveLength(2);
      expect(specs[0].name).toBe('test_tool');
      expect(specs[1].name).toBe('schema_tool');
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

      const specs = listOllamaToolSpecs();

      expect(specs).toHaveLength(1);
      expect(specs[0].name).toBe('complex_tool');
      expect(specs[0].parameters).toEqual({ type: 'object', properties: {} }); // No Zod schema
    });
  });

  describe('buildOllamaToolingSystemPrompt', () => {
    it('builds system prompt with no tools', () => {
      const prompt = buildOllamaToolingSystemPrompt([]);

      expect(prompt).toContain('You can use available tools to complete tasks.');
      expect(prompt).toContain('@@CALL|tool_name|arguments');
      expect(prompt).toContain('Examples:');
      expect(prompt).toContain('@@CALL|get_time|{"locale":"en-US"}');
      expect(prompt).toContain('@@CALL|add|{"a":2,"b":3}');
      expect(prompt).toContain('Available tools:');
      expect(prompt).not.toContain('Tool: '); // No tools listed
    });

    it('builds system prompt with single tool', () => {
      const prompt = buildOllamaToolingSystemPrompt([mockTool]);

      expect(prompt).toContain('Available tools:');
      expect(prompt).toContain('Tool: test_tool');
      expect(prompt).toContain('Description: A test tool for testing');
      expect(prompt).toContain('Parameters (JSON Schema):');
      expect(prompt).toContain('"type": "object"');
      expect(prompt).toContain('"properties": {}');
    });

    it('builds system prompt with multiple tools', () => {
      const prompt = buildOllamaToolingSystemPrompt([mockTool, mockToolWithSchema]);

      expect(prompt).toContain('Tool: test_tool');
      expect(prompt).toContain('Tool: schema_tool');
      expect(prompt).toContain('Description: A test tool for testing');
      expect(prompt).toContain('Description: A tool with Zod schema');
      
      // Should have two separate tool sections
      const toolSections = prompt.split('Tool: ').length - 1;
      expect(toolSections).toBe(2);
    });

    it('formats JSON schema properly in prompt', async () => {
      const { default: zodToJsonSchema } = await import('zod-to-json-schema');
      (zodToJsonSchema as any).mockReturnValue({
        type: 'object',
        properties: {
          name: { type: 'string', description: 'The name' },
          age: { type: 'number', minimum: 0 },
          active: { type: 'boolean' }
        },
        required: ['name']
      });

      const toolWithComplexSchema: RegisteredTool = {
        name: 'complex_schema_tool',
        description: 'Tool with complex schema',
        parameters: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'The name' },
            age: { type: 'number', minimum: 0 },
            active: { type: 'boolean' }
          },
          required: ['name']
        },
        argsSchema: z.object({
          name: z.string(),
          age: z.number().min(0),
          active: z.boolean()
        }),
        execute: vi.fn()
      };

      const prompt = buildOllamaToolingSystemPrompt([toolWithComplexSchema]);

      expect(prompt).toContain('Tool: complex_schema_tool');
      expect(prompt).toContain('"type": "object"');
      expect(prompt).toContain('"properties": {');
      expect(prompt).toContain('"name": {');
      expect(prompt).toContain('"type": "string"');
      expect(prompt).toContain('"required": [');
      expect(prompt).toContain('"name"');
    });

    it('uses default tools from registry when no tools provided', () => {
      (listToolDefs as any).mockReturnValue([mockTool]);

      const prompt = buildOllamaToolingSystemPrompt();

      expect(prompt).toContain('Tool: test_tool');
      expect(listToolDefs).toHaveBeenCalled();
    });

    it('includes all required prompt sections', () => {
      const prompt = buildOllamaToolingSystemPrompt([mockTool]);

      // Check for all required sections
      expect(prompt).toContain('You can use available tools to complete tasks.');
      expect(prompt).toContain('When a tool is required, use this format:');
      expect(prompt).toContain('@@CALL|tool_name|arguments');
      expect(prompt).toContain('Examples:');
      expect(prompt).toContain('@@CALL|get_time|{"locale":"en-US"}');
      expect(prompt).toContain('@@CALL|get_time|'); // Empty args example
      expect(prompt).toContain('@@CALL|add|{"a":2,"b":3}');
      expect(prompt).toContain('@@CALL|echo|Hello world'); // String args example
      expect(prompt).toContain('The tool call should be on its own line.');
      expect(prompt).toContain('Arguments can be JSON objects, simple values, or omitted entirely.');
      expect(prompt).toContain('Available tools:');
    });

    it('handles tools with special characters in descriptions', () => {
      const specialTool: RegisteredTool = {
        name: 'special_tool',
        description: 'Tool with "quotes", newlines\nand special chars: @#$%^&*()',
        parameters: { type: 'object', properties: {} },
        execute: vi.fn()
      };

      const prompt = buildOllamaToolingSystemPrompt([specialTool]);

      expect(prompt).toContain('Tool: special_tool');
      expect(prompt).toContain('Description: Tool with "quotes", newlines\nand special chars: @#$%^&*()');
    });

    it('separates multiple tools with double newlines', () => {
      const tool1: RegisteredTool = {
        name: 'tool1',
        description: 'First tool',
        parameters: { type: 'object', properties: {} },
        execute: vi.fn()
      };

      const tool2: RegisteredTool = {
        name: 'tool2',
        description: 'Second tool',
        parameters: { type: 'object', properties: {} },
        execute: vi.fn()
      };

      const prompt = buildOllamaToolingSystemPrompt([tool1, tool2]);

      // Should have double newlines between tool definitions
      expect(prompt).toMatch(/Tool: tool1[\s\S]*?\n\nTool: tool2/);
    });
  });

  describe('suggestedOllamaToolModels', () => {
    it('contains expected model capabilities', () => {
      expect(suggestedOllamaToolModels).toBeInstanceOf(Array);
      expect(suggestedOllamaToolModels.length).toBeGreaterThan(0);
    });

    it('has functionary models marked as tool-use-optimized', () => {
      const functionaryModels = suggestedOllamaToolModels.filter(m => 
        m.model.includes('functionary')
      );

      expect(functionaryModels.length).toBeGreaterThan(0);
      functionaryModels.forEach(model => {
        expect(model.capability).toBe('tool-use-optimized');
        expect(model.notes).toContain('Function calling');
      });
    });

    it('has qwen and llama models marked as good-when-prompted', () => {
      const qwenModels = suggestedOllamaToolModels.filter(m => 
        m.model.includes('qwen')
      );
      const llamaModels = suggestedOllamaToolModels.filter(m => 
        m.model.includes('llama')
      );

      expect(qwenModels.length).toBeGreaterThan(0);
      expect(llamaModels.length).toBeGreaterThan(0);

      [...qwenModels, ...llamaModels].forEach(model => {
        expect(model.capability).toBe('good-when-prompted');
      });
    });

    it('has all required properties for each model', () => {
      suggestedOllamaToolModels.forEach(model => {
        expect(model).toHaveProperty('model');
        expect(model).toHaveProperty('capability');
        expect(typeof model.model).toBe('string');
        expect(model.model.length).toBeGreaterThan(0);
        expect(['tool-use-optimized', 'good-when-prompted', 'unknown']).toContain(model.capability);
        
        if (model.notes) {
          expect(typeof model.notes).toBe('string');
        }
      });
    });

    it('includes specific expected models', () => {
      const modelNames = suggestedOllamaToolModels.map(m => m.model);

      expect(modelNames).toContain('functionary-small:latest');
      expect(modelNames).toContain('functionary:latest');
      expect(modelNames).toContain('qwen2.5:7b');
      expect(modelNames).toContain('llama3.1:8b');
    });

    it('has no duplicate model names', () => {
      const modelNames = suggestedOllamaToolModels.map(m => m.model);
      const uniqueNames = [...new Set(modelNames)];

      expect(modelNames.length).toBe(uniqueNames.length);
    });
  });
});
