import { z } from 'zod';
import type { 
  JsonRpcRequest, 
  JsonRpcResponse, 
  JsonRpcError,
  ToolsListRequest,
  ToolsCallRequest,
  ToolInfo,
  McpServerConfig
} from './types';
import { createLogger, type Logger } from './logger.js';
import { zodToJsonSchemaObject } from './schema-converter.js';
import { PermissionManager } from './permissions.js';

export class McpServer {
  private logger: Logger;
  private config: McpServerConfig;
  private permissions?: PermissionManager;
  private runCounter = 0;

  constructor(config: McpServerConfig) {
    this.config = config;
    this.logger = createLogger(config.onLog);
    
    if (config.permissions) {
      this.permissions = new PermissionManager(
        'mcp-permissions', // localStorage key instead of file path
        this.logger,
        config.permissions.check
      );
    }
  }

  async init(): Promise<void> {
    if (this.permissions) {
      await this.permissions.init();
    }
    this.logger.info('MCP Server initialized');
  }

  async handleRequest(request: JsonRpcRequest): Promise<JsonRpcResponse> {
    this.logger.debug('Handling request', { method: request.method, id: request.id });

    try {
      switch (request.method) {
        case 'tools/list':
          return await this.handleToolsList(request as ToolsListRequest);
        
        case 'tools/call':
          return await this.handleToolsCall(request as ToolsCallRequest);
        
        default:
          return this.errorResponse(request.id, -32601, 'Method not found');
      }
    } catch (error) {
      this.logger.error('Request handler error', { error, method: request.method });
      return this.errorResponse(
        request.id, 
        -32603, 
        'Internal error',
        { message: error instanceof Error ? error.message : 'Unknown error' }
      );
    }
  }

  private async handleToolsList(request: ToolsListRequest): Promise<JsonRpcResponse> {
    const tools = this.config.registry.listTools();
    
    const toolInfos: ToolInfo[] = tools.map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: zodToJsonSchemaObject(tool.argsSchema),
      outputSchema: zodToJsonSchemaObject(tool.resultSchema),
      scopes: tool.scopes || [],
      sideEffects: tool.sideEffects ?? true,
    }));

    this.logger.info('Listed tools', { count: toolInfos.length });

    return {
      jsonrpc: '2.0',
      id: request.id,
      result: { tools: toolInfos },
    };
  }

  private async handleToolsCall(request: ToolsCallRequest): Promise<JsonRpcResponse> {
    const { name, arguments: args, stream = false } = request.params;
    const runId = `run-${++this.runCounter}-${Date.now()}`;

    this.logger.info('Tool call requested', { name, runId, stream });

    // Get tool
    const tool = this.config.registry.getTool(name);
    if (!tool) {
      return this.errorResponse(request.id, -32602, `Tool not found: ${name}`);
    }

    // Check permissions if configured
    if (this.permissions) {
      const toolDef = this.config.registry.listTools().find(t => t.name === name);
      const scopes = toolDef?.scopes || [];
      
      if (scopes.length > 0) {
        const decision = await this.permissions.check({
          toolName: name,
          scopes,
          runId,
        });

        if (!decision.allow) {
          this.logger.warn('Tool call denied', { name, runId, reason: decision.reason });
          return this.errorResponse(
            request.id, 
            -32603, 
            'Permission denied',
            { reason: decision.reason, scopes }
          );
        }
      }
    }

    // Validate arguments
    if (tool.argsSchema) {
      try {
        // Debug logging for argument validation
        console.log(`🔧 Validating args for tool "${name}":`, JSON.stringify(args, null, 2));
        const validated = tool.argsSchema.parse(args);
        Object.assign(args as any, validated);
      } catch (error) {
        if (error instanceof z.ZodError) {
          console.error(`❌ Tool "${name}" argument validation failed:`, {
            receivedArgs: args,
            zodErrors: error.errors
          });
          return this.errorResponse(
            request.id,
            -32602,
            'Invalid arguments',
            { errors: error.errors }
          );
        }
      }
    }

    // Execute tool
    const controller = new AbortController();
    try {
      const result = await tool.execute(args, {
        signal: controller.signal,
      });

      // Validate result
      if (tool.resultSchema) {
        try {
          tool.resultSchema.parse(result);
        } catch (error) {
          this.logger.warn('Tool result validation failed', { name, runId, error });
        }
      }

      this.logger.info('Tool call completed', { name, runId });
      
      return {
        jsonrpc: '2.0',
        id: request.id,
        result,
      };
    } catch (error) {
      this.logger.error('Tool execution failed', { name, runId, error });
      return this.errorResponse(
        request.id,
        -32603,
        'Tool execution failed',
        { message: error instanceof Error ? error.message : 'Unknown error' }
      );
    }
  }

  private errorResponse(
    id: string | number,
    code: number,
    message: string,
    data?: unknown
  ): JsonRpcResponse {
    const error: JsonRpcError = { code, message };
    if (data !== undefined) {
      error.data = data;
    }
    return {
      jsonrpc: '2.0',
      id,
      error,
    };
  }

  // Factory function
  static create(config: McpServerConfig): McpServer {
    return new McpServer(config);
  }
}

// Export factory function
export const createMcpServer = McpServer.create;

// Re-export types
export * from './types.js';
export * from './logger.js';
export * from './permissions.js';
