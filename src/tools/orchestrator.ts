/**
 * Tool Orchestrator - Manages multi-turn tool execution loops across providers
 * 
 * This orchestrator handles the complex dance of:
 * 1. Detecting when a model wants to call tools
 * 2. Executing those tools via MCP
 * 3. Feeding results back to the model
 * 4. Continuing until the model is satisfied (no more tool calls)
 * 
 * Each provider has different mechanics:
 * - OpenAI: Native function calling with tool_calls/tool responses
 * - Anthropic: Native tool support (Claude 3.5+) or fallback to text parsing
 * - Ollama: Text-based tool calling with structured continuation
 */

import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';
import { executeToolViaMcp } from './mcpBridge';
import { getTool } from './registry';
import type { OpenAIFunctionCall } from '../lib/openai';
import { detectToolCalls, type DetectedToolCall } from '../lib/toolCall';
import type { OllamaMessage } from '../lib/ollama';

// Standardized tool execution result for consistent handling across providers
export interface ToolExecutionResult {
  id: string;
  name: string;
  args: unknown;
  ok: boolean;
  result?: unknown;
  error?: { message: string; details?: unknown };
  durationMs: number;
  category?: string; // From tool registry metadata
}

// Provider-agnostic tool orchestration context
export interface ToolOrchestrationContext {
  conversationId?: string;
  signal?: AbortSignal;
  onToolStart?: (toolName: string, args: unknown) => void;
  onToolComplete?: (result: ToolExecutionResult) => void;
  onToolError?: (error: { name: string; message: string; details?: unknown }) => void;
}

/**
 * Create a timeout promise that rejects after the specified duration
 */
const createTimeoutPromise = (timeoutMs: number, toolName: string): Promise<never> => {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Tool "${toolName}" timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
};

/**
 * Execute a single tool with timeout and abort handling
 */
export const executeSingleTool = async (
  name: string,
  args: unknown,
  context: ToolOrchestrationContext
): Promise<ToolExecutionResult> => {
  const startTime = Date.now();
  
  // Get tool metadata for enriched results and timeout configuration
  const toolDef = getTool(name);
  const category = toolDef?.category;
  const toolTimeout = toolDef?.timeoutMs || 30000; // Default 30s timeout
  
  // Notify orchestration context of tool start
  context.onToolStart?.(name, args);
  
  try {
    // Create abort controller for this specific tool execution
    const toolAbortController = new AbortController();
    
    // If the orchestration context has an abort signal, forward it
    if (context.signal) {
      const contextAbortHandler = () => {
        toolAbortController.abort();
      };
      context.signal.addEventListener('abort', contextAbortHandler);
      
      // Clean up listener when tool completes
      const cleanup = () => {
        context.signal?.removeEventListener('abort', contextAbortHandler);
      };
      
      // Race between tool execution, timeout, and abort
      const executionPromise = executeToolViaMcp(name, args, { 
        conversationId: context.conversationId,
        signal: toolAbortController.signal
      });
      
      const timeoutPromise = createTimeoutPromise(toolTimeout, name);
      
      let mcpResult;
      try {
        mcpResult = await Promise.race([executionPromise, timeoutPromise]);
      } finally {
        cleanup();
      }
      
      const result: ToolExecutionResult = {
        id: `tool-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name,
        args,
        ok: mcpResult.ok,
        durationMs: Date.now() - startTime,
        category,
        ...(mcpResult.ok 
          ? { result: mcpResult.result }
          : { error: mcpResult.error }
        )
      };
      
      // Notify orchestration context
      if (result.ok) {
        context.onToolComplete?.(result);
      } else {
        context.onToolError?.({
          name,
          message: result.error?.message || 'Tool execution failed',
          details: result.error?.details
        });
      }
      
      return result;
    } else {
      // No context abort signal, just handle timeout
      const executionPromise = executeToolViaMcp(name, args, { 
        conversationId: context.conversationId 
      });
      
      const timeoutPromise = createTimeoutPromise(toolTimeout, name);
      
      const mcpResult = await Promise.race([executionPromise, timeoutPromise]);
      
      const result: ToolExecutionResult = {
        id: `tool-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name,
        args,
        ok: mcpResult.ok,
        durationMs: Date.now() - startTime,
        category,
        ...(mcpResult.ok 
          ? { result: mcpResult.result }
          : { error: mcpResult.error }
        )
      };
      
      // Notify orchestration context
      if (result.ok) {
        context.onToolComplete?.(result);
      } else {
        context.onToolError?.({
          name,
          message: result.error?.message || 'Tool execution failed',
          details: result.error?.details
        });
      }
      
      return result;
    }
    
  } catch (error) {
    const isTimeout = error instanceof Error && error.message.includes('timed out');
    const isAborted = error instanceof Error && (error.name === 'AbortError' || error.message.includes('aborted'));
    
    let errorMessage = 'Unknown tool execution error';
    if (isTimeout) {
      errorMessage = `Tool execution timed out after ${toolTimeout}ms`;
    } else if (isAborted) {
      errorMessage = 'Tool execution was cancelled';
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    const errorResult: ToolExecutionResult = {
      id: `tool-error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      args,
      ok: false,
      error: {
        message: errorMessage,
        details: error instanceof Error ? { 
          name: error.name, 
          stack: error.stack,
          isTimeout,
          isAborted,
          configuredTimeout: toolTimeout
        } : error
      },
      durationMs: Date.now() - startTime,
      category
    };
    
    context.onToolError?.({
      name,
      message: errorResult.error?.message || 'Tool execution failed',
      details: errorResult.error?.details
    });
    
    return errorResult;
  }
};

/**
 * OpenAI Function Calling Orchestrator
 * 
 * Handles the proper multi-turn conversation pattern:
 * 1. Model responds with function_call(s)
 * 2. We execute the tools
 * 3. We add tool result messages to conversation
 * 4. We continue the conversation until model stops calling tools
 */
export interface OpenAIToolLoopParams {
  apiKey: string;
  model: string;
  messages: ChatCompletionMessageParam[];
  tools: ChatCompletionTool[];
  options?: {
    temperature?: number;
    max_tokens?: number;
    top_p?: number;
    frequency_penalty?: number;
    presence_penalty?: number;
  };
  context: ToolOrchestrationContext;
  onDelta: (text: string) => void;
  onMessage: (message: ChatCompletionMessageParam) => void; // Called for each complete message in the loop
  maxTurns?: number; // Safety limit to prevent infinite loops
}

export const orchestrateOpenAIToolLoop = async (params: OpenAIToolLoopParams): Promise<{
  finalMessages: ChatCompletionMessageParam[];
  toolResults: ToolExecutionResult[];
  totalTurns: number;
}> => {
  const {
    apiKey,
    model,
    messages: initialMessages,
    tools,
    options = {},
    context,
    onDelta,
    onMessage,
    maxTurns = 10
  } = params;

  let currentMessages = [...initialMessages];
  const allToolResults: ToolExecutionResult[] = [];
  let turns = 0;

  // Import OpenAI dynamically to avoid circular deps
  const { default: OpenAI } = await import('openai');
  const client = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true,
  });

  while (turns < maxTurns) {
    turns++;
    
    if (context.signal?.aborted) {
      throw new Error('Tool orchestration aborted');
    }

    // Make the API call
    const stream = await client.chat.completions.create({
      model,
      messages: currentMessages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: tools.length > 0 ? 'auto' : undefined,
      stream: true,
      ...options,
    }, {
      signal: context.signal,
    });

    let assistantMessage = '';
    const functionCalls: OpenAIFunctionCall[] = [];
    let finishReason: string | null = null;

    // Process the stream
    for await (const chunk of stream) {
      if (context.signal?.aborted) {
        break;
      }

      const choice = chunk.choices[0];
      
      // Accumulate assistant text
      if (choice?.delta?.content) {
        assistantMessage += choice.delta.content;
        onDelta(choice.delta.content);
      }

      // Collect function calls
      if (choice?.delta?.tool_calls) {
        for (const toolCall of choice.delta.tool_calls) {
          if (toolCall.id && toolCall.function) {
            const existingCall = functionCalls.find(fc => fc.id === toolCall.id);
            if (existingCall) {
              // Accumulate arguments across chunks
              if (toolCall.function.arguments) {
                existingCall.arguments += toolCall.function.arguments;
              }
            } else {
              functionCalls.push({
                id: toolCall.id,
                name: toolCall.function.name || '',
                arguments: toolCall.function.arguments || '',
              });
            }
          }
        }
      }

      // Capture finish reason
      if (choice?.finish_reason) {
        finishReason = choice.finish_reason;
      }
    }

    // Add the assistant message to conversation history
    const assistantMsg: ChatCompletionMessageParam = {
      role: 'assistant',
      content: assistantMessage || null,
      ...(functionCalls.length > 0 ? {
        tool_calls: functionCalls.map(fc => ({
          id: fc.id,
          type: 'function' as const,
          function: {
            name: fc.name,
            arguments: fc.arguments,
          },
        })),
      } : {}),
    };
    
    currentMessages.push(assistantMsg);
    onMessage(assistantMsg);

    // If no tool calls, we're done
    if (finishReason !== 'tool_calls' || functionCalls.length === 0) {
      break;
    }

    // Execute all function calls in parallel
    const toolExecutionPromises = functionCalls.map(async (call) => {
      try {
        // Parse arguments safely
        const args = call.arguments ? JSON.parse(call.arguments) : {};
        
        // Execute the tool
        const result = await executeSingleTool(call.name, args, context);
        
        // Create tool result message for OpenAI format
        const toolMessage: ChatCompletionMessageParam = {
          role: 'tool',
          tool_call_id: call.id,
          content: result.ok 
            ? JSON.stringify(result.result)
            : `Error: ${result.error?.message || 'Tool execution failed'}`,
        };
        
        return { result, message: toolMessage };
      } catch (error) {
        // Handle JSON parse errors or other issues
        const errorMessage: ChatCompletionMessageParam = {
          role: 'tool',
          tool_call_id: call.id,
          content: `Error: ${error instanceof Error ? error.message : 'Tool execution failed'}`,
        };
        
        const errorResult: ToolExecutionResult = {
          id: `tool-error-${Date.now()}`,
          name: call.name,
          args: call.arguments,
          ok: false,
          error: { message: error instanceof Error ? error.message : 'Unknown error' },
          durationMs: 0,
        };
        
        return { result: errorResult, message: errorMessage };
      }
    });

    const toolExecutions = await Promise.all(toolExecutionPromises);
    
    // Add tool results to conversation and collect for return
    for (const { result, message } of toolExecutions) {
      currentMessages.push(message);
      onMessage(message);
      allToolResults.push(result);
    }
  }

  return {
    finalMessages: currentMessages,
    toolResults: allToolResults,
    totalTurns: turns,
  };
};

/**
 * Ollama Tool Loop Orchestrator
 * 
 * Ollama doesn't have native function calling, so we:
 * 1. Stream the initial response and detect tool calls via text parsing
 * 2. Execute detected tools via MCP
 * 3. Create a follow-up conversation with structured tool results
 * 4. Continue until no more tool calls are detected
 * 
 * This gives Ollama models the ability to reason with tool results and continue
 * the conversation, rather than just executing tools and stopping.
 */
export interface OllamaToolLoopParams {
  baseUrl: string;
  model: string;
  messages: OllamaMessage[];
  options?: {
    temperature?: number;
    num_predict?: number;
    top_p?: number;
    top_k?: number;
    num_ctx?: number;
    repeat_last_n?: number;
    repeat_penalty?: number;
    seed?: number;
    mirostat?: number;
    mirostat_eta?: number;
    mirostat_tau?: number;
    tfs_z?: number;
    min_p?: number;
  };
  context: ToolOrchestrationContext;
  onDelta: (text: string) => void;
  onMessage: (message: OllamaMessage) => void; // Called for each complete message in the loop
  maxTurns?: number; // Safety limit to prevent infinite loops
}

export const orchestrateOllamaToolLoop = async (params: OllamaToolLoopParams): Promise<{
  finalMessages: OllamaMessage[];
  toolResults: ToolExecutionResult[];
  totalTurns: number;
}> => {
  const {
    baseUrl,
    model,
    messages: initialMessages,
    options = {},
    context,
    onDelta,
    onMessage,
    maxTurns = 5
  } = params;

  let currentMessages = [...initialMessages];
  const allToolResults: ToolExecutionResult[] = [];
  let turns = 0;

  // Import Ollama stream function dynamically to avoid circular deps
  const { chatStream } = await import('../lib/ollama');

  while (turns < maxTurns) {
    turns++;
    
    if (context.signal?.aborted) {
      throw new Error('Ollama tool orchestration aborted');
    }

    console.log(`🔄 Ollama tool loop turn ${turns}/${maxTurns}`);

    let assistantResponse = '';
    let streamError: Error | null = null;

    // Stream the response from Ollama
    await new Promise<void>((resolve, reject) => {
      chatStream({
        baseUrl,
        model,
        messages: currentMessages,
        options,
        signal: context.signal,
        onDelta: (delta) => {
          assistantResponse += delta;
          onDelta(delta);
        },
        onRawLine: () => {
          // We don't need raw line handling for tool orchestration
        },
        onDone: () => {
          resolve();
        },
        onError: (error) => {
          streamError = error instanceof Error ? error : new Error('Ollama streaming failed');
          reject(streamError);
        }
      });
    });

    if (streamError) {
      throw streamError;
    }

    // Add the assistant response to message history
    const assistantMessage: OllamaMessage = {
      role: 'assistant',
      content: assistantResponse
    };
    currentMessages.push(assistantMessage);
    onMessage(assistantMessage);

    // Detect tool calls in the assistant response
    const detectedCalls = detectToolCalls(assistantResponse);
    
    if (detectedCalls.length === 0) {
      // No tool calls detected, we're done
      console.log(`✅ Ollama loop completed: no tools detected in turn ${turns}`);
      break;
    }

    console.log(`🔧 Detected ${detectedCalls.length} tool calls in Ollama response:`, detectedCalls.map(c => c.name));

    // Execute all detected tools in parallel
    const toolExecutionPromises = detectedCalls.map(async (call: DetectedToolCall) => {
      return await executeSingleTool(call.name, call.args, context);
    });

    const toolResults = await Promise.all(toolExecutionPromises);
    allToolResults.push(...toolResults);

    // Create structured tool results context for the next turn
    // This is key: we format the tool results in a way that helps the model understand and continue
    const toolResultsText = toolResults.map(result => {
      if (result.ok) {
        return `Tool "${result.name}" completed successfully in ${result.durationMs}ms:\n\`\`\`json\n${JSON.stringify(result.result, null, 2)}\n\`\`\``;
      } else {
        return `Tool "${result.name}" failed: ${result.error?.message || 'Unknown error'}`;
      }
    }).join('\n\n');

    // Add a structured user message that provides tool results and asks the model to continue
    const toolResultMessage: OllamaMessage = {
      role: 'user',
      content: `Here are the results from the tools you called:\n\n${toolResultsText}\n\nBased on these results, please continue your response. You can call more tools if needed using the same @@CALL|tool_name|arguments format.`
    };
    
    currentMessages.push(toolResultMessage);
    onMessage(toolResultMessage);

    console.log(`📤 Added tool results to conversation for turn ${turns + 1}`);
  }

  if (turns >= maxTurns) {
    console.warn(`⚠️  Ollama tool loop reached maximum turns (${maxTurns}), stopping to prevent infinite loop`);
  }

  return {
    finalMessages: currentMessages,
    toolResults: allToolResults,
    totalTurns: turns,
  };
};
