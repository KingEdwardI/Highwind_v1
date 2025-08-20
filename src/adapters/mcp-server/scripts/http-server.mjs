#!/usr/bin/env node

import express from 'express';
import { createMcpServer } from '../dist/index.js';

// Simple registry for demo
const tools = new Map();
tools.set('echo', {
  name: 'echo',
  description: 'Echo back input',
  scopes: [],
  sideEffects: false,
  execute: async (args) => ({ message: args.text || 'Hello!' })
});

const server = createMcpServer({
  registry: {
    listTools: () => Array.from(tools.values()),
    getTool: (name) => tools.get(name)
  },
  permissions: {
    check: async () => ({ allow: true }) // Allow all for demo
  }
});

await server.init();

const app = express();
app.use(express.json());

app.post('/mcp', async (req, res) => {
  try {
    const response = await server.handleRequest(req.body);
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3456, () => {
  console.log('🚀 MCP HTTP Server running on http://localhost:3456/mcp');
  console.log('Try: curl -X POST http://localhost:3456/mcp -H "Content-Type: application/json" -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'');
});
