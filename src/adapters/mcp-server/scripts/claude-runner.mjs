#!/usr/bin/env node

/**
 * Claude Desktop MCP Server Runner
 * 
 * Add this to your Claude Desktop config:
 * {
 *   "mcpServers": {
 *     "highwind": {
 *       "command": "node",
 *       "args": ["/path/to/this/claude-runner.mjs"]
 *     }
 *   }
 * }
 */

import { createMcpServer } from '../dist/index.js';
import { readFile } from 'fs/promises';

// Register your actual tools here
const tools = new Map();

// Example tool
tools.set('fs.read', {
  name: 'fs.read',
  description: 'Read a file safely',
  scopes: ['fs:read'],
  sideEffects: false,
  execute: async (args) => {
    if (!args.path || typeof args.path !== 'string') {
      throw new Error('path is required');
    }
    
    // Basic safety check
    if (args.path.includes('..') || args.path.startsWith('/')) {
      throw new Error('Path not allowed for security');
    }
    
    const content = await readFile(args.path, 'utf-8');
    return { content, size: content.length };
  }
});

const server = createMcpServer({
  registry: {
    listTools: () => Array.from(tools.values()),
    getTool: (name) => tools.get(name)
  },
  permissions: {
    check: async (req) => {
      // In real usage, you'd want more sophisticated permission logic
      console.error(`Permission check: ${req.toolName} wants ${req.scopes.join(', ')}`);
      return { allow: true, remember: true };
    }
  },
  onLog: (level, message, meta) => {
    console.error(`[${level}] ${message}`, meta ? JSON.stringify(meta) : '');
  }
});

await server.init();

// Handle stdin/stdout JSON-RPC (Claude Desktop protocol)
process.stdin.on('data', async (chunk) => {
  const lines = chunk.toString().split('\n').filter(Boolean);
  
  for (const line of lines) {
    try {
      const request = JSON.parse(line);
      const response = await server.handleRequest(request);
      console.log(JSON.stringify(response));
    } catch (error) {
      console.log(JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' }
      }));
    }
  }
});

console.error('🤖 Highwind MCP Server ready for Claude Desktop');
