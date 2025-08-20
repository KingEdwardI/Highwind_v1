import { describe, it, expect, beforeEach } from 'vitest';
import { createMcpServer } from '../src/index';
import { z } from 'zod';

describe('MCP Server', () => {
  let server: ReturnType<typeof createMcpServer>;
  let testTool: any;

  beforeEach(() => {
    testTool = {
      name: 'test.echo',
      description: 'Echo back the input',
      argsSchema: z.object({ message: z.string() }),
      resultSchema: z.object({ echo: z.string() }),
      scopes: [],
      sideEffects: false,
      execute: async (args: any) => ({ echo: args.message }),
    };

    server = createMcpServer({
      registry: {
        listTools: () => [testTool],
        getTool: (name: string) => name === 'test.echo' ? testTool : undefined,
      },
    });
  });

  describe('tools/list', () => {
    it('should return list of available tools', async () => {
      const response = await server.handleRequest({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
      });

      expect(response).toEqual({
        jsonrpc: '2.0',
        id: 1,
        result: {
          tools: [{
            name: 'test.echo',
            description: 'Echo back the input',
            inputSchema: {
              type: 'object',
              properties: {
                message: { type: 'string' },
              },
              required: ['message'],
              additionalProperties: false,
            },
            outputSchema: {
              type: 'object',
              properties: {
                echo: { type: 'string' },
              },
              required: ['echo'],
              additionalProperties: false,
            },
            scopes: [],
            sideEffects: false,
          }],
        },
      });
    });
  });

  describe('tools/call', () => {
    it('should execute tool with valid arguments', async () => {
      const response = await server.handleRequest({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'test.echo',
          arguments: { message: 'Hello, MCP!' },
        },
      });

      expect(response).toEqual({
        jsonrpc: '2.0',
        id: 2,
        result: { echo: 'Hello, MCP!' },
      });
    });

    it('should return error for invalid arguments', async () => {
      const response = await server.handleRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'test.echo',
          arguments: { wrongField: 'test' },
        },
      });

      expect(response).toHaveProperty('error');
      expect(response.error?.code).toBe(-32602);
      expect(response.error?.message).toBe('Invalid arguments');
    });

    it('should return error for unknown tool', async () => {
      const response = await server.handleRequest({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'unknown.tool',
          arguments: {},
        },
      });

      expect(response).toHaveProperty('error');
      expect(response.error?.code).toBe(-32602);
      expect(response.error?.message).toContain('Tool not found');
    });
  });

  describe('permissions', () => {
    it('should deny tool execution when permission check fails', async () => {
      const toolWithScopes = {
        ...testTool,
        scopes: ['test:write'],
      };

      const serverWithPerms = createMcpServer({
        registry: {
          listTools: () => [toolWithScopes],
          getTool: () => toolWithScopes,
        },
        permissions: {
          check: async () => ({
            allow: false,
            reason: 'Test denial',
          }),
        },
      });

      const response = await serverWithPerms.handleRequest({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'test.echo',
          arguments: { message: 'test' },
        },
      });

      expect(response).toHaveProperty('error');
      expect(response.error?.message).toBe('Permission denied');
      expect(response.error?.data).toHaveProperty('reason', 'Test denial');
    });
  });
});
