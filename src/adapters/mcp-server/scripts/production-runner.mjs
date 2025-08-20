#!/usr/bin/env node

/**
 * Production MCP Server - uses your actual tool registry
 */

import { createMcpServer } from '../dist/index.js';
import { registerBuiltins } from '../../../tools/registerBuiltins.js';
import { listToolDefs, getTool } from '../../../tools/registry.js';

// Initialize your tool registry
registerBuiltins();

const server = createMcpServer({
  registry: {
    listTools: listToolDefs,
    getTool: (name) => {
      const tool = getTool(name);
      if (!tool) return undefined;
      
      // Adapt your tool format to MCP format if needed
      return {
        execute: tool.execute,
        argsSchema: tool.argsSchema,
        resultSchema: tool.resultSchema,
      };
    }
  },
  permissions: {
    check: async (req) => {
      // TODO: Replace with your permission system
      console.error(`🔐 Permission needed: ${req.toolName} wants ${req.scopes.join(', ')}`);
      
      // For now, allow safe operations
      const safeScopePatterns = ['fs:read', 'time:*', 'math:*'];
      const isAllowed = req.scopes.every(scope => 
        safeScopePatterns.some(pattern => 
          pattern === scope || (pattern.endsWith(':*') && scope.startsWith(pattern.slice(0, -1)))
        )
      );
      
      return { 
        allow: isAllowed, 
        reason: isAllowed ? 'Safe operation' : 'Requires explicit approval',
        remember: true 
      };
    }
  },
  onLog: (level, message, meta) => {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] ${level.toUpperCase()}: ${message}`, 
      meta ? JSON.stringify(meta, null, 2) : '');
  }
});

await server.init();

// Handle JSON-RPC over stdin/stdout
let buffer = '';

process.stdin.on('data', async (chunk) => {
  buffer += chunk.toString();
  
  // Process complete JSON objects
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
        error: { code: -32700, message: 'Parse error', data: error.message }
      };
      process.stdout.write(JSON.stringify(errorResponse) + '\n');
    }
  }
});

process.stdin.resume();
console.error('🚀 Highwind MCP Server (Production) ready');
