#!/usr/bin/env node

/**
 * MCP Server runner that uses your app's actual tools
 * Add this to Claude Desktop config:
 * 
 * {
 *   "mcpServers": {
 *     "highwind": {
 *       "command": "node",
 *       "args": ["/Users/eddie/workspace/Highwind_v2/src/adapters/mcp-server/scripts/app-runner.mjs"]
 *     }
 *   }
 * }
 */

import { createIntegratedMcpServer } from '../dist/integration.js';

const server = createIntegratedMcpServer({
  onLog: (level, message, meta) => {
    // Log to stderr so it doesn't interfere with JSON-RPC
    console.error(`[${level}] ${message}`, meta ? JSON.stringify(meta) : '');
  }
});

await server.init();

// Handle stdin/stdout JSON-RPC protocol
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
console.error('🚀 Highwind MCP Server ready with your app tools');
