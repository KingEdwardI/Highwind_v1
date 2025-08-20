#!/usr/bin/env node

// Run from project root: node src/adapters/mcp-server/scripts/demo.mjs
import { createMcpServer } from '../dist/index.js';

// Since we're in a TypeScript project, we'll create inline tools for the demo
const readFileTool = {
  name: 'porygon.fs.readFile',
  description: 'Read a UTF-8 file',
  scopes: ['fs:read'],
  sideEffects: false,
  async execute(args) {
    const { readFile } = await import('fs/promises');
    const content = await readFile(args.path, 'utf-8');
    return {
      content,
      bytes: Buffer.byteLength(content, 'utf-8'),
    };
  },
};

// Simple in-memory registry for demo
const toolRegistry = new Map();
const registerTool = (tool) => toolRegistry.set(tool.name, tool);
const listToolDefs = () => Array.from(toolRegistry.values());
const getTool = (name) => toolRegistry.get(name);

// Register sample tool
registerTool(readFileTool);

// Create server
const server = createMcpServer({
  registry: {
    listTools: listToolDefs,
    getTool,
  },
  permissions: {
    check: async (req) => {
      console.log(`\n🔐 Permission Request:`);
      console.log(`   Tool: ${req.toolName}`);
      console.log(`   Scopes: ${req.scopes.join(', ')}`);
      console.log(`   Run ID: ${req.runId}`);
      
      // Demo: allow fs:read, deny others
      const allow = req.scopes.includes('fs:read');
      console.log(`   Decision: ${allow ? '✅ ALLOW' : '❌ DENY'}\n`);
      
      return {
        allow,
        remember: false,
        reason: allow ? 'Demo allows fs:read' : 'Demo only allows fs:read',
      };
    },
  },
  onLog: (level, message, meta) => {
    const icon = {
      debug: '🔍',
      info: '📘',
      warn: '⚠️',
      error: '❌',
    }[level] || '📝';
    
    console.log(`${icon} [${level.toUpperCase()}] ${message}`);
    if (meta && Object.keys(meta).length > 0) {
      console.log('   ', JSON.stringify(meta, null, 2).replace(/\n/g, '\n    '));
    }
  },
});

// Initialize
await server.init();

console.log('🚀 MCP Server Demo\n');

// Demo 1: List tools
console.log('=== Demo 1: Listing Tools ===');
const listRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/list',
};

const listResponse = await server.handleRequest(listRequest);
console.log('Response:', JSON.stringify(listResponse, null, 2));

// Demo 2: Call allowed tool
console.log('\n\n=== Demo 2: Call Allowed Tool (fs:read) ===');
const callRequest = {
  jsonrpc: '2.0',
  id: 2,
  method: 'tools/call',
  params: {
    name: 'porygon.fs.readFile',
    arguments: { path: 'package.json' },
  },
};

const callResponse = await server.handleRequest(callRequest);
console.log('Response:', JSON.stringify({
  ...callResponse,
  result: callResponse.result ? {
    ...callResponse.result,
    content: callResponse.result.content?.substring(0, 100) + '...',
  } : undefined,
}, null, 2));

// Demo 3: Call with bad arguments
console.log('\n\n=== Demo 3: Call with Invalid Arguments ===');
const badCallRequest = {
  jsonrpc: '2.0',
  id: 3,
  method: 'tools/call',
  params: {
    name: 'porygon.fs.readFile',
    arguments: { wrongField: 'test' },
  },
};

const badCallResponse = await server.handleRequest(badCallRequest);
console.log('Response:', JSON.stringify(badCallResponse, null, 2));

// Demo 4: Create a tool that would be denied
console.log('\n\n=== Demo 4: Call Denied Tool (network:*) ===');

// Register a network tool
registerTool({
  name: 'test.network.fetch',
  description: 'Fetch a URL',
  scopes: ['network:*'],
  sideEffects: false,
  async execute() {
    return { status: 200 };
  },
});

const deniedRequest = {
  jsonrpc: '2.0',
  id: 4,
  method: 'tools/call',
  params: {
    name: 'test.network.fetch',
    arguments: {},
  },
};

const deniedResponse = await server.handleRequest(deniedRequest);
console.log('Response:', JSON.stringify(deniedResponse, null, 2));

console.log('\n✨ Demo complete!');
