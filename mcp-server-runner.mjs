#!/usr/bin/env node

/**
 * Production MCP Server Runner for Claude Desktop
 * 
 * Add this to your Claude Desktop config:
 * {
 *   "mcpServers": {
 *     "highwind": {
 *       "command": "node",
 *       "args": ["/Users/eddie/workspace/Highwind_v2/mcp-server-runner.mjs"]
 *     }
 *   }
 * }
 */

import { startStdinStdoutMcpServer } from './src/services/mcpServer.js';

// Start the MCP server for Claude Desktop
await startStdinStdoutMcpServer();
