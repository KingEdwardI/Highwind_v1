import { describe, it, expect, beforeEach } from 'vitest';
import { registerTool, getTool, listTools, registerTools, listToolDefs, clearRegistry } from '../registry';
import type { RegisteredTool } from '../types';

describe('tools registry', () => {
  let mockTool: RegisteredTool;

  beforeEach(() => {
    // Clear the registry before each test
    clearRegistry();
    
    mockTool = {
      name: 'test_tool',
      description: 'A test tool',
      parameters: {
        type: 'object',
        properties: {
          input: { type: 'string' }
        }
      },
      handler: vi.fn()
    };
  });

  describe('registerTool', () => {
    it('registers a single tool', () => {
      registerTool(mockTool);
      
      const retrieved = getTool('test_tool');
      expect(retrieved).toBeDefined();
      expect(retrieved?.name).toBe('test_tool');
      expect(retrieved?.description).toBe('A test tool');
    });

    it('overwrites existing tool with same name', () => {
      const firstTool = { ...mockTool, description: 'First description' };
      const secondTool = { ...mockTool, description: 'Second description' };
      
      registerTool(firstTool);
      registerTool(secondTool);
      
      const retrieved = getTool('test_tool');
      expect(retrieved?.description).toBe('Second description');
    });
  });

  describe('getTool', () => {
    it('returns undefined for non-existent tool', () => {
      const tool = getTool('non_existent');
      expect(tool).toBeUndefined();
    });

    it('returns registered tool by name', () => {
      registerTool(mockTool);
      
      const tool = getTool('test_tool');
      expect(tool).toBe(mockTool);
    });

    it('is case-sensitive', () => {
      registerTool(mockTool);
      
      const tool = getTool('TEST_TOOL');
      expect(tool).toBeUndefined();
    });
  });

  describe('listTools', () => {
    it('returns empty array when no tools registered', () => {
      const tools = listTools();
      expect(tools).toEqual([]);
    });

    it('returns sorted list of tool names', () => {
      const tool1 = { ...mockTool, name: 'zebra_tool' };
      const tool2 = { ...mockTool, name: 'alpha_tool' };
      const tool3 = { ...mockTool, name: 'beta_tool' };
      
      registerTool(tool1);
      registerTool(tool2);
      registerTool(tool3);
      
      const tools = listTools();
      expect(tools).toEqual(['alpha_tool', 'beta_tool', 'zebra_tool']);
    });

    it('returns only tool names, not full definitions', () => {
      registerTool(mockTool);
      
      const tools = listTools();
      expect(tools).toEqual(['test_tool']);
      expect(typeof tools[0]).toBe('string');
    });
  });

  describe('registerTools', () => {
    it('registers multiple tools at once', () => {
      const tool1 = { ...mockTool, name: 'tool1' };
      const tool2 = { ...mockTool, name: 'tool2' };
      const tool3 = { ...mockTool, name: 'tool3' };
      
      registerTools([tool1, tool2, tool3]);
      
      expect(getTool('tool1')).toBeDefined();
      expect(getTool('tool2')).toBeDefined();
      expect(getTool('tool3')).toBeDefined();
    });

    it('handles empty array', () => {
      registerTools([]);
      
      const tools = listTools();
      expect(tools).toEqual([]);
    });

    it('overwrites existing tools when registering multiple', () => {
      const firstTool = { ...mockTool, name: 'overwrite_tool', description: 'First' };
      const secondTool = { ...mockTool, name: 'overwrite_tool', description: 'Second' };
      
      registerTools([firstTool]);
      registerTools([secondTool]);
      
      const retrieved = getTool('overwrite_tool');
      expect(retrieved?.description).toBe('Second');
    });
  });

  describe('listToolDefs', () => {
    it('returns empty array when no tools registered', () => {
      const tools = listToolDefs();
      expect(tools).toEqual([]);
    });

    it('returns full tool definitions', () => {
      registerTool(mockTool);
      
      const tools = listToolDefs();
      expect(tools).toHaveLength(1);
      expect(tools[0]).toBe(mockTool);
      expect(tools[0].name).toBe('test_tool');
      expect(tools[0].description).toBe('A test tool');
    });

    it('returns all registered tools', () => {
      const tool1 = { ...mockTool, name: 'tool1' };
      const tool2 = { ...mockTool, name: 'tool2' };
      
      registerTools([tool1, tool2]);
      
      const tools = listToolDefs();
      expect(tools).toHaveLength(2);
      expect(tools).toContain(tool1);
      expect(tools).toContain(tool2);
    });
  });

  describe('registry state isolation', () => {
    it('maintains state between operations', () => {
      registerTool(mockTool);
      
      expect(getTool('test_tool')).toBeDefined();
      expect(listTools()).toContain('test_tool');
      expect(listToolDefs()).toContain(mockTool);
    });

    it('does not clear registry when registerTools([]) is called', () => {
      registerTool(mockTool);
      expect(getTool('test_tool')).toBeDefined();
      
      registerTools([]);
      // registerTools([]) doesn't clear the registry, it just doesn't add new tools
      expect(getTool('test_tool')).toBeDefined();
      expect(listTools()).toEqual(['test_tool']);
      expect(listToolDefs()).toEqual([mockTool]);
    });
  });
});
