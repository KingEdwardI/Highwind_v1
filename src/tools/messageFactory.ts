/**
 * Tool Message Factory - Creates standardized tool-related messages for Redux state
 * 
 * This factory ensures consistent message shapes across all providers and tool executions,
 * with proper metadata from the tool registry for rich UI display.
 */

import { getTool } from './registry';
import type { ToolExecutionResult } from './orchestrator';
import type { Message } from '../store/chat/types';
import type { DetectedToolCall } from '../lib/toolCall';

/**
 * Create a standardized tool result message for Redux state
 */
export const createToolResultMessage = (
  baseId: string,
  result: ToolExecutionResult,
  options: {
    timestamp?: string;
    model?: string;
  } = {}
): Message => {
  const { timestamp = new Date().toISOString(), model = 'Tool' } = options;
  
  // Get additional metadata from tool registry
  const toolDef = getTool(result.name);
  const categoryDisplay = result.category || toolDef?.category || 'tool';
  const title = toolDef?.title || result.name;
  
  // Create rich text content with metadata
  const statusEmoji = result.ok ? '✅' : '❌';
  const categoryBadge = categoryDisplay ? ` (${categoryDisplay})` : '';
  const durationText = `${result.durationMs}ms`;
  
  let textContent: string;
  if (result.ok) {
    textContent = `${statusEmoji} **${title}**${categoryBadge} — ${durationText}\n\`\`\`json\n${JSON.stringify(result.result, null, 2)}\n\`\`\``;
  } else {
    textContent = `${statusEmoji} **${title} Error**${categoryBadge} — ${durationText}\n${result.error?.message || 'Unknown error'}`;
    
    // Add error details if available
    if (result.error?.details) {
      textContent += `\n\`\`\`json\n${JSON.stringify(result.error.details, null, 2)}\n\`\`\``;
    }
  }
  
  return {
    id: `${baseId}-tool-${result.id}`,
    text: textContent,
    isUser: false,
    timestamp,
    status: result.ok ? 'sent' : 'failed',
    model,
    kind: 'tool',
    // Store tool execution metadata for ToolCallBubble and debugging
    toolCalls: [{
      name: result.name,
      args: result.args,
      raw: `Tool execution: ${result.name} (${result.durationMs}ms)`,
      format: 'orchestrated', // Mark as orchestrated vs detected
    }],
    // Add error details if failed
    ...(result.ok ? {} : { errorDetails: result.error }),
    // Enhanced metrics for tool executions
    metrics: {
      toolExecutions: 1,
      // Include tool-specific metrics if available
      ...(toolDef?.scopes ? { toolScopes: toolDef.scopes } : {}),
    },
    responseTime: result.durationMs,
  };
};

/**
 * Create a tool error message for Redux state
 */
export const createToolErrorMessage = (
  baseId: string,
  toolName: string,
  error: { message: string; details?: unknown },
  options: {
    timestamp?: string;
    model?: string;
    args?: unknown;
  } = {}
): Message => {
  const { timestamp = new Date().toISOString(), model = 'Tool', args } = options;
  
  // Get tool metadata for richer error display
  const toolDef = getTool(toolName);
  const title = toolDef?.title || toolName;
  const categoryDisplay = toolDef?.category || 'tool';
  
  return {
    id: `${baseId}-tool-error-${Date.now()}`,
    text: `❌ **${title} Error** (${categoryDisplay})\n${error.message}`,
    isUser: false,
    timestamp,
    status: 'failed',
    model,
    kind: 'tool',
    errorDetails: error.details,
    toolCalls: args ? [{
      name: toolName,
      args,
      raw: `Tool execution failed: ${toolName}`,
      format: 'orchestrated',
    }] : undefined,
  };
};

/**
 * Create a tool execution status message (for showing progress)
 */
export const createToolStatusMessage = (
  baseId: string,
  toolName: string,
  status: 'starting' | 'executing',
  args?: unknown,
  options: {
    timestamp?: string;
    model?: string;
  } = {}
): Message => {
  const { timestamp = new Date().toISOString(), model = 'Tool' } = options;
  
  const toolDef = getTool(toolName);
  const title = toolDef?.title || toolName;
  const categoryDisplay = toolDef?.category || 'tool';
  
  const statusText = status === 'starting' ? '🔧 Starting' : '⏳ Executing';
  
  return {
    id: `${baseId}-tool-status-${Date.now()}`,
    text: `${statusText} **${title}** (${categoryDisplay})${args ? `\n\`\`\`json\n${JSON.stringify(args, null, 2)}\n\`\`\`` : ''}`,
    isUser: false,
    timestamp,
    status: 'sending',
    model,
    kind: 'tool',
    toolCalls: args ? [{
      name: toolName,
      args,
      raw: `Tool ${status}: ${toolName}`,
      format: 'orchestrated',
    }] : undefined,
  };
};

/**
 * Enhanced tool call metadata for UI display
 */
export interface EnhancedToolCall extends DetectedToolCall {
  // Additional metadata from tool registry
  title?: string;
  category?: string;
  description?: string;
  scopes?: string[];
  sideEffects?: boolean;
  // Execution metadata (if available)
  result?: unknown;
  error?: { message: string; details?: unknown };
  durationMs?: number;
  status?: 'pending' | 'executing' | 'completed' | 'failed';
}

/**
 * Enhance detected tool calls with registry metadata
 */
export const enhanceToolCalls = (toolCalls: DetectedToolCall[]): EnhancedToolCall[] => {
  return toolCalls.map(call => {
    const toolDef = getTool(call.name);
    
    return {
      ...call,
      title: toolDef?.title,
      category: toolDef?.category,
      description: toolDef?.description,
      scopes: toolDef?.scopes,
      sideEffects: toolDef?.sideEffects,
      status: 'pending', // Default status for detected calls
    };
  });
};
