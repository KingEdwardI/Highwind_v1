/**
 * MCP Server Service - Exposes MCP endpoints for external access
 * This allows Claude Desktop, HTTP clients, and other MCP clients to use your tools
 */

import { getMcpServerInstance, setMcpPermissionHandler } from '../tools/mcpBridge';

/**
 * Start MCP server for external access
 * This can be called from your main app initialization
 */
export const startMcpService = async () => {
  const server = getMcpServerInstance();
  
  // Set up permission handler for external clients
  setMcpPermissionHandler(async (toolName, scopes) => {
    // For external clients, we can be more permissive with safe operations
    const safeScopePatterns = [
      'time:read',
      'math:*', 
      'echo:*',
      'fs:read', // Only reading files
    ];
    
    const isAllowed = scopes.every(scope => 
      safeScopePatterns.some(pattern => 
        pattern === scope || (pattern.endsWith(':*') && scope.startsWith(pattern.slice(0, -1)))
      )
    );
    
    console.log(`🔐 External MCP permission check: ${toolName} (${scopes.join(', ')}) -> ${isAllowed ? 'ALLOW' : 'DENY'}`);
    
    return {
      allow: isAllowed,
      remember: true,
      reason: isAllowed ? 'Safe operation for external client' : 'Requires explicit approval'
    };
  });

  await server.init();
  console.log('🚀 MCP Server ready for external clients');
  
  return server;
};

/**
 * Handle stdin/stdout JSON-RPC (for Claude Desktop)
 */
export const startStdinStdoutMcpServer = async () => {
  const server = await startMcpService();
  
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
  console.error('📡 MCP Server listening on stdin/stdout for Claude Desktop');
};

/**
 * Create HTTP endpoints (if you want to add Express later)
 */
export const createMcpHttpHandler = async () => {
  const server = await startMcpService();
  
  return async (req: any, res: any) => {
    try {
      if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
      }
      
      const response = await server.handleRequest(req.body);
      res.json(response);
    } catch (error) {
      res.status(500).json({ 
        jsonrpc: '2.0', 
        id: null, 
        error: { code: -32603, message: 'Internal error' } 
      });
    }
  };
};
