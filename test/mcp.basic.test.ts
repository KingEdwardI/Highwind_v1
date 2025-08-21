import { describe, it, expect, beforeEach } from 'vitest';
import { createMcpServer } from '@highwind/mcp-server';
import { registerTool, clearRegistry, listToolDefs } from '@highwind/tools';
import { z } from 'zod';

describe('MCP Integration Tests', () => {
  beforeEach(() => {
    // Clear registry before each test
    clearRegistry();
  });

  it('should list and call registered tools', async () => {
    // Register a test tool
    registerTool({
      name: 'test-echo',
      description: 'Echo test tool',
      argsSchema: z.object({ message: z.string() }),
      resultSchema: z.object({ echo: z.string() }),
      execute: async ({ message }) => ({ echo: message }),
    });

    // Create MCP server with always-allow permission bridge
    const mcp = createMcpServer({
      registry: {
        listTools: listToolDefs,
        getTool: (name: string) => {
          const tools = listToolDefs();
          const tool = tools.find(t => t.name === name);
          return tool ? {
            execute: tool.execute,
            argsSchema: tool.argsSchema,
            resultSchema: tool.resultSchema
          } : undefined;
        },
      },
      permissionBridge: async () => 'allow'
    });

    // Test tools/list
    const listResponse = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 'test-1',
      method: 'tools/list',
    });

    expect(listResponse.id).toBe('test-1');
    expect(listResponse.result).toBeDefined();
    const result = listResponse.result as { tools: any[] };
    expect(result.tools.some(t => t.name === 'test-echo')).toBe(true);

    // Test tools/call
    const callResponse = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 'test-2',
      method: 'tools/call',
      params: {
        name: 'test-echo',
        arguments: { message: 'hello world' }
      }
    });

    expect(callResponse.id).toBe('test-2');
    expect(callResponse.result).toEqual({ echo: 'hello world' });
  });

  it('should handle permission denial', async () => {
    // Register a test tool with scopes
    registerTool({
      name: 'test-restricted',
      description: 'Restricted test tool',
      argsSchema: z.object({ data: z.string() }),
      resultSchema: z.object({ result: z.string() }),
      scopes: ['test:restricted'],
      execute: async ({ data }) => ({ result: `processed: ${data}` }),
    });

    // Create MCP server with always-deny permission bridge
    const mcp = createMcpServer({
      registry: {
        listTools: listToolDefs,
        getTool: (name: string) => {
          const tools = listToolDefs();
          const tool = tools.find(t => t.name === name);
          return tool ? {
            execute: tool.execute,
            argsSchema: tool.argsSchema,
            resultSchema: tool.resultSchema
          } : undefined;
        },
      },
      permissionBridge: async () => 'deny'
    });

    // Test that permission denial blocks execution
    const callResponse = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 'test-3',
      method: 'tools/call',
      params: {
        name: 'test-restricted',
        arguments: { data: 'test data' }
      }
    });

    expect(callResponse.id).toBe('test-3');
    expect(callResponse.error).toBeDefined();
    expect(callResponse.error?.message).toBe('Permission denied');
  });

  it('should handle unknown tools gracefully', async () => {
    const mcp = createMcpServer({
      registry: {
        listTools: () => [],
        getTool: () => undefined,
      },
      permissionBridge: async () => 'allow'
    });

    const callResponse = await mcp.handleRequest({
      jsonrpc: '2.0',
      id: 'test-4',
      method: 'tools/call',
      params: {
        name: 'nonexistent-tool',
        arguments: {}
      }
    });

    expect(callResponse.id).toBe('test-4');
    expect(callResponse.error).toBeDefined();
    expect(callResponse.error?.message).toContain('Tool not found');
  });
});
