#!/usr/bin/env node

/**
 * Simple MCP Server Runner - Works with your existing tools
 * No complex imports, just works!
 */

import { createMcpServer } from '../dist/index.js';

// Recreate the time tool inline (avoids import issues)
const getTimeTool = {
  name: 'get_time',
  description: 'Return the current time.',
  scopes: ['time:read'],
  sideEffects: false,
  argsSchema: {
    parse: (input) => {
      if (!input || typeof input !== 'object') return {};
      return {
        locale: typeof input.locale === 'string' ? input.locale : undefined,
        timeZone: typeof input.timeZone === 'string' ? input.timeZone : undefined,
      };
    }
  },
  execute: async (args) => {
    const now = new Date();
    const iso = now.toISOString();
    const formatter = new Intl.DateTimeFormat(args?.locale || undefined, {
      dateStyle: 'full',
      timeStyle: 'long',
      timeZone: args?.timeZone,
    });
    return { iso, formatted: formatter.format(now) };
  },
};

const echoTool = {
  name: 'echo',
  description: 'Echo back the input message',
  scopes: ['echo:*'],
  sideEffects: false,
  execute: async (args) => {
    return { message: args?.text || 'Hello!' };
  },
};

// Simple registry
const tools = new Map();
tools.set('get_time', getTimeTool);
tools.set('echo', echoTool);

const server = createMcpServer({
  registry: {
    listTools: () => Array.from(tools.values()),
    getTool: (name) => tools.get(name),
  },
  permissions: {
    check: async (req) => {
      // Allow safe operations
      const safeScopePatterns = ['time:read', 'echo:*'];
      const isAllowed = req.scopes.every(scope => 
        safeScopePatterns.some(pattern => 
          pattern === scope || (pattern.endsWith(':*') && scope.startsWith(pattern.slice(0, -1)))
        )
      );
      
      console.error(`🔐 Permission check: ${req.toolName} (${req.scopes.join(', ')}) -> ${isAllowed ? 'ALLOW' : 'DENY'}`);
      
      return {
        allow: isAllowed,
        remember: true,
        reason: isAllowed ? 'Safe operation' : 'Requires approval'
      };
    },
  },
  onLog: (level, message, meta) => {
    console.error(`[${level}] ${message}`, meta ? JSON.stringify(meta) : '');
  }
});

await server.init();

// Handle JSON-RPC over stdin/stdout (for Claude Desktop)
let buffer = '';

process.stdin.on('data', async (chunk) => {
  buffer += chunk.toString();
  
  while (true) {
    const newlineIndex = buffer.indexOf('\n');
    if (newlineIndex === -1) break;
    
    const line = buffer.slice(0, newlineIndex);
    buffer = buffer.slice(newlineIndex + 1);
    
    if (!line.trim()) continue;
    
    try {
      const request = JSON.parse(line);
      const response = await server.handleRequest(request);
      process.stdout.write(JSON.stringify(response) + '\n');
    } catch (error) {
      const errorResponse = {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' }
      };
      process.stdout.write(JSON.stringify(errorResponse) + '\n');
    }
  }
});

process.stdin.resume();
console.error('🚀 Simple MCP Server ready with time and echo tools');
