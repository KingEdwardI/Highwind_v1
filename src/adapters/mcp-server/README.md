# MCP Server for AetherGarden

**Handoff Note**: This MCP server bridges our tool registry to JSON-RPC, with built-in permissions.  
Start it, list tools, call them safely. Everything's wired and ready to grow. 🌱

## Quickstart

```bash
# From project root
pnpm install
pnpm build

# Run the demo
node src/adapters/mcp-server/scripts/demo.mjs
```

## API Specification

### `tools/list`

Lists all available tools with their schemas.

**Request:**
```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "method": "tools/list"
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "result": {
    "tools": [
      {
        "name": "porygon.fs.readFile",
        "description": "Read a UTF-8 file",
        "inputSchema": { "type": "object", "properties": { "path": { "type": "string" } } },
        "outputSchema": { "type": "object", "properties": { "content": { "type": "string" } } },
        "scopes": ["fs:read"],
        "sideEffects": false
      }
    ]
  }
}
```

### `tools/call`

Executes a tool with the provided arguments.

**Request:**
```json
{
  "jsonrpc": "2.0",
  "id": "2",
  "method": "tools/call",
  "params": {
    "name": "porygon.fs.readFile",
    "arguments": { "path": "README.md" },
    "stream": false
  }
}
```

**Response (success):**
```json
{
  "jsonrpc": "2.0",
  "id": "2",
  "result": {
    "content": "# File contents here...",
    "bytes": 1234
  }
}
```

**Response (permission denied):**
```json
{
  "jsonrpc": "2.0",
  "id": "2",
  "error": {
    "code": -32603,
    "message": "Permission denied",
    "data": {
      "reason": "Scope fs:read not allowed",
      "scopes": ["fs:read"]
    }
  }
}
```

## ToolSpec → JSON Schema Mapping

The server automatically converts Zod schemas to JSON Schema format:
- `z.string()` → `{ "type": "string" }`
- `z.number()` → `{ "type": "number" }`
- `z.object()` → `{ "type": "object", "properties": {...} }`
- Complex Zod types are handled by `zod-to-json-schema`

## Permission Flow

1. Tool declares required scopes (e.g., `["fs:read", "network:*"]`)
2. On `tools/call`, server checks permissions:
   - **Cached**: Return immediately
   - **Unknown**: Call permission callback
   - **No callback**: Deny by default
3. Decisions can be remembered (stored in `permissions.json`)

### Example Permission Callback

```typescript
const server = createMcpServer({
  registry,
  permissions: {
    check: async (req) => {
      // In real app, show UI prompt
      console.log(`Allow ${req.toolName} to access ${req.scopes.join(', ')}?`);
      
      return {
        allow: true,
        remember: true,
        reason: 'User approved'
      };
    }
  }
});
```

## Dev Server Modes

### Stdin/Stdout Mode (for CLI integration)
```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node server.js
```

### WebSocket Mode (for UI integration)
```javascript
// Coming in v1.1
const server = createMcpServer({ ... });
server.listen({ mode: 'websocket', port: 3456 });
```

## Environment Variables

- `MCP_PERMISSIONS_PATH`: Path to permissions store (default: `./permissions.json`)
- `NODE_ENV`: Set to `production` to disable console logging

## Known Limits & Next Steps

### Current Limitations
- No retry logic for failed tool calls
- Fixed timeout (30s) for all tools  
- Tools run in same process (no isolation)
- Basic streaming support only

### Planned Enhancements
1. **Retries & Circuit Breakers**: Exponential backoff, circuit breaker pattern
2. **Configurable Timeouts**: Per-tool timeout settings
3. **Process Isolation**: Run tools in child processes with resource limits
4. **Enhanced Streaming**: Backpressure handling, chunked uploads
5. **Metrics Integration**: Prometheus metrics for tool usage
6. **UI Permission Prompts**: Valefor integration for interactive permissions

## Integration with Shiva Core

```typescript
import { createMcpServer } from '@adapters/mcp-server';
import { toolRegistry } from '@tools/registry';

const mcpAdapter = createMcpServer({
  registry: toolRegistry,
  permissions: {
    check: async (req) => {
      // Forward to Valefor UI
      return await uiBridge.requestPermission(req);
    }
  },
  onLog: (level, message, meta) => {
    // Forward to Observation Ward
    observationWard.log({ level, message, ...meta });
  }
});

await mcpAdapter.init();

// Handle JSON-RPC requests
const response = await mcpAdapter.handleRequest(request);
```
