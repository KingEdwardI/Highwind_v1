// Message-related listeners - streaming, tool calls, and message handling

import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, setMessageError, setMessageToolCalls } from '../chatSlice';
import type { OllamaMessage } from '../../lib/ollama';
import { toOpenAIMessages } from '../../lib/openai';
import { anthropicChatStream, toAnthropicMessages } from '../../lib/anthropic';
import { listOpenAITools, getOriginalToolName } from '../../tools/providerAdapters/openai';
import { orchestrateOpenAIToolLoop, orchestrateOllamaToolLoop, type ToolOrchestrationContext } from '../../tools/orchestrator';
import { createToolResultMessage, createToolErrorMessage } from '../../tools/messageFactory';

// import { listToolDefs } from '../../tools/registry';
// import { buildOllamaToolingSystemPrompt } from '../../tools/providerAdapters/ollama';
import { detectToolCalls } from '../../lib/toolCall';
import { invokeTool } from '../toolSlice';
import { OLLAMA_BASE_URL } from '../../lib/config';
import type { RootState } from '../index';
import { controllerMap, extractErrorDetails, getSystemMetricsSnapshot } from './shared';
import { filterValidMessages, toOllamaMessage, isOpenAIModel, isAnthropicModel } from '../../lib/ramda-utils';

// Listen for new user messages and handle chat streaming
export const addMessageListener = {
  actionCreator: addMessage,
  effect: async (action: any, listenerApi: any) => {
    const message = action.payload;
    
    // Auto-create conversation if none exists and this is a user message
    if (message.isUser) {
      const state = listenerApi.getState() as RootState;
      if (!state.chat.currentConversationId) {
        listenerApi.dispatch(createConversation({}));
      }
    }
    
    // Only handle user messages for chat streaming (AI responses will be handled separately)
    if (!message.isUser) return;
    
    // Set loading state
    listenerApi.dispatch(setLoading(true));
    listenerApi.dispatch(setError(null));
    
    try {
      // Update message status to sent
      listenerApi.dispatch(updateMessageStatus({ id: message.id, status: 'sent' }));

      const state = listenerApi.getState() as RootState;
      const { selectedModel, messages, activeAbortId, currentConversationId } = state.chat;
      const { chat: chatSettings } = state.settings.settings;
      const { dev: devState } = state;

      // Prevent concurrent generations unless canceled
      if (activeAbortId) {
        listenerApi.dispatch(setError('Another response is in progress. Cancel it first.'));
        return;
      }

      // Handle OpenAI models with proper function-calling loop
      console.log(`🔀 Provider routing: ${selectedModel} -> ${isOpenAIModel(selectedModel) ? 'OpenAI' : isAnthropicModel(selectedModel) ? 'Anthropic' : 'Ollama'}`);
      if (isOpenAIModel(selectedModel)) {
        const openaiApiKey = state.settings.settings.credentials.openaiApiKey;
        
        if (!openaiApiKey?.trim()) {
          listenerApi.dispatch(setError('OpenAI API key is required. Please set it in Settings.'));
          return;
        }

        // Build message history for OpenAI
        const openaiHistory = toOpenAIMessages(filterValidMessages(messages));

        // System prompt is now handled at conversation creation
        // Just ensure it's in the API call history if it exists in messages
        const systemMessage = messages.find(m => m.kind === 'system');
        if (systemMessage?.text?.trim()) {
          openaiHistory.unshift({ role: 'system', content: systemMessage.text });
        }

        // Placeholder assistant message for the initial response
        const assistantId = Date.now().toString();
        listenerApi.dispatch(addMessage({
          id: assistantId,
          text: '',
          isUser: false,
          timestamp: new Date().toISOString(),
          status: 'sending',
          model: selectedModel,
        }));

        // Track AbortController for proper cancellation
        const controller = new AbortController();
        controllerMap.set(assistantId, controller);
        listenerApi.dispatch(setActiveAbortId(assistantId));

        const startTime = Date.now();
        const baselinePromise = getSystemMetricsSnapshot();

        // Get available tools for OpenAI (force rebuild to ensure fresh mappings)
        const tools = listOpenAITools(true);
        // Filter out tools that aren't runnable in the current environment (e.g., fs tools in browser)
        const isTauri = typeof window !== 'undefined' && (window as any).__TAURI__;
        const usableTools = tools.filter(t => {
          const original = getOriginalToolName(t.function.name);
          const isFsTool = original.startsWith('porygon.fs.');
          return isTauri ? true : !isFsTool;
        });
        console.log(`🔧 Available tools for ${selectedModel}:`, usableTools.length);
        
        // Debug: Log actual tool names and schemas being sent to OpenAI
        usableTools.forEach(tool => {
          console.log(`🔧 Tool: "${tool.function.name}" - ${tool.function.description}`);
          console.log(`🔧 Parameters:`, JSON.stringify(tool.function.parameters, null, 2));
          if (!/^[a-zA-Z0-9_-]+$/.test(tool.function.name)) {
            console.error(`❌ Invalid tool name: "${tool.function.name}" doesn't match OpenAI pattern!`);
          }
        });

        // Set up orchestration context for tool execution feedback
        const orchestrationContext: ToolOrchestrationContext = {
          conversationId: currentConversationId || undefined,
          signal: controller.signal,
          onToolStart: (toolName, args) => {
            console.log(`🔧 Starting tool execution: ${toolName}`, args);
          },
          onToolComplete: (result) => {
            console.log(`✅ Tool completed: ${result.name} (${result.durationMs}ms)`, result.result);
            
            // Add standardized tool result message to Redux state
            const toolMessage = createToolResultMessage(assistantId, result);
            listenerApi.dispatch(addMessage(toolMessage));
          },
          onToolError: (error) => {
            console.error(`❌ Tool failed: ${error.name}`, error.message);
            
            // Add standardized tool error message to Redux state
            const errorMessage = createToolErrorMessage(assistantId, error.name, {
              message: error.message,
              details: error.details
            });
            listenerApi.dispatch(addMessage(errorMessage));
          }
        };

        try {
          // Use the orchestrated tool loop for proper multi-turn function calling
          const result = await orchestrateOpenAIToolLoop({
            apiKey: openaiApiKey,
            model: selectedModel,
            messages: openaiHistory,
            tools: usableTools,
            options: {
              temperature: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.temperature ?? chatSettings.temperature : chatSettings.temperature,
              max_tokens: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.maxTokens ?? chatSettings.maxTokens : chatSettings.maxTokens,
              top_p: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topP : undefined,
              frequency_penalty: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.frequencyPenalty ?? 0.0 : 0.0,
              presence_penalty: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.presencePenalty ?? 0.0 : 0.0,
            },
            context: orchestrationContext,
            onDelta: (delta) => {
              listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
            },
            onMessage: (message) => {
              // Each complete message in the loop (assistant, tool results)
              const content = typeof message.content === 'string' ? message.content : JSON.stringify(message.content);
              console.log(`📨 OpenAI loop message:`, message.role, content?.substring(0, 100));
            },
            maxTurns: 5, // Prevent infinite loops
          });

          console.log(`🎯 OpenAI tool loop completed: ${result.totalTurns} turns, ${result.toolResults.length} tools executed`);

          // Capture timing and token metrics (approximate since we don't have direct access to usage)
          const responseTime = Date.now() - startTime;
          const tokens = 0; // TODO: Extract from OpenAI usage when available
          
          Promise.all([baselinePromise, getSystemMetricsSnapshot()]).then(([baseline, post]) => {
            const cpu = post?.cpu_usage_percent;
            const memUsed = post?.mem_used_bytes;
            const rxDelta = baseline && post ? Math.max(0, post.net_total_received_bytes - baseline.net_total_received_bytes) : undefined;
            const txDelta = baseline && post ? Math.max(0, post.net_total_transmitted_bytes - baseline.net_total_transmitted_bytes) : undefined;

            listenerApi.dispatch(updateMessageMetrics({
              id: assistantId,
              tokens,
              responseTime,
              metrics: {
                cpuUsagePercent: cpu,
                memUsedBytes: memUsed,
                netRxBytes: rxDelta,
                netTxBytes: txDelta,
                toolExecutions: result.toolResults.length,
                conversationTurns: result.totalTurns,
              }
            }));
          });

          // Tool detection and execution (if any) - check for additional tool calls in response text
          const state = listenerApi.getState() as RootState;
          const fullText = state.chat.messages.find(m => m.id === assistantId)?.text || '';
          if (fullText) {
            const toolCalls = detectToolCalls(fullText);
            if (toolCalls && toolCalls.length > 0) {
              listenerApi.dispatch(setMessageToolCalls({ id: assistantId, toolCalls }));
              // Note: OpenAI tool execution is handled by orchestration, but we still want to show detected calls in UI
            }
          }

          // Mark as completed and clear loading state
          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);

        } catch (error) {
          console.error('OpenAI tool orchestration failed:', error);
          const errorDetails = extractErrorDetails(error);
          listenerApi.dispatch(setMessageError({ id: assistantId, message: 'OpenAI request failed', details: errorDetails }));
          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'failed' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        }
        
        return;
      }

      // Handle Anthropic models separately
      if (isAnthropicModel(selectedModel)) {
        const anthropicApiKey = state.settings.settings.credentials.anthropicApiKey;
        
        if (!anthropicApiKey?.trim()) {
          listenerApi.dispatch(setError('Anthropic API key is required. Please set it in Settings.'));
          return;
        }

        // Build message history for Anthropic
        const anthropicHistory = toAnthropicMessages(filterValidMessages(messages));

        // Placeholder assistant message
        const assistantId = Date.now().toString();
        listenerApi.dispatch(addMessage({
          id: assistantId,
          text: '',
          isUser: false,
          timestamp: new Date().toISOString(),
          status: 'sending',
          model: selectedModel,
        }));

        // Track AbortController in a module map for true abort
        const controller = new AbortController();
        controllerMap.set(assistantId, controller);
        listenerApi.dispatch(setActiveAbortId(assistantId));

        let lastRaw: unknown = null;
        let chunkCount = 0;
        const startTime = Date.now();
        const baselinePromise = getSystemMetricsSnapshot();

        // System prompt is handled by conversation creation and existing messages
        await anthropicChatStream({
          apiKey: anthropicApiKey,
          model: selectedModel,
          messages: anthropicHistory,
          systemPrompt: undefined,
          options: {
            temperature: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.temperature ?? chatSettings.temperature : chatSettings.temperature,
            max_tokens: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.maxTokens ?? chatSettings.maxTokens : chatSettings.maxTokens,
            top_p: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topP : undefined,
            top_k: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topK : undefined,
          },
          signal: controller.signal,
          onDelta: (delta) => {
            listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
          },
          onRawChunk: (chunk) => {
            lastRaw = chunk;
            chunkCount += 1;
            if (state.settings?.settings?.chat?.storeRawChunks) {
              listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk }));
            }
          },
          onDone: (summary) => {
            // Push a final aggregate chunk summarizing the stream (only if raw chunks are enabled)
            if (state.settings?.settings?.chat?.storeRawChunks) {
              listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: {
                aggregate: true,
                provider: 'anthropic',
                chunkCount,
                last: lastRaw ?? null,
                summary,
              }}));
            }
            
            // Capture timing and token metrics
            const responseTime = Date.now() - startTime;
            const tokens = summary.outputTokens || 0;
            
            Promise.all([baselinePromise, getSystemMetricsSnapshot()]).then(([baseline, post]) => {
              const cpu = post?.cpu_usage_percent;
              const memUsed = post?.mem_used_bytes;
              const rxDelta = baseline && post ? Math.max(0, post.net_total_received_bytes - baseline.net_total_received_bytes) : undefined;
              const txDelta = baseline && post ? Math.max(0, post.net_total_transmitted_bytes - baseline.net_total_transmitted_bytes) : undefined;
              const bytesReceivedDuringStream = summary.bytesReceived;

              listenerApi.dispatch(updateMessageMetrics({
                id: assistantId,
                tokens,
                responseTime,
                metrics: {
                  cpuUsagePercent: cpu,
                  memUsedBytes: memUsed,
                  netRxBytes: rxDelta,
                  netTxBytes: txDelta,
                  bytesReceivedDuringStream,
                }
              }));
            });

            // Tool detection and execution (if any)
            const fullText = state.chat.messages.find(m => m.id === assistantId)?.text || '';
            if (fullText) {
              const toolCalls = detectToolCalls(fullText);
              if (toolCalls && toolCalls.length > 0) {
                listenerApi.dispatch(setMessageToolCalls({ id: assistantId, toolCalls }));
                toolCalls.forEach((toolCall) => {
                  const toolInvocation = {
                    id: `${assistantId}-${toolCall.name}-${Date.now()}`,
                    name: toolCall.name,
                    args: toolCall.args,
                    timestamp: new Date().toISOString(),
                    initiatedBy: 'assistant' as const,
                  };
                  listenerApi.dispatch(invokeTool(toolInvocation));
                });
              }
            }

            // Mark as received and clear loading
            listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
            listenerApi.dispatch(setLoading(false));
            listenerApi.dispatch(setActiveAbortId(null));
            controllerMap.delete(assistantId);
          },
          onError: (error) => {
            const errorDetails = extractErrorDetails(error);
            listenerApi.dispatch(setMessageError({ id: assistantId, message: 'Anthropic request failed', details: errorDetails }));
            listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'failed' }));
            listenerApi.dispatch(setLoading(false));
            listenerApi.dispatch(setActiveAbortId(null));
            controllerMap.delete(assistantId);
          },
        });
        return;
      }

      // Handle Ollama models with orchestrated tool loop
      // System prompt is handled by conversation creation and existing messages
      const history: OllamaMessage[] = filterValidMessages(messages).map(toOllamaMessage);

      // Placeholder assistant message for the initial response
      const assistantId = Date.now().toString();
      listenerApi.dispatch(addMessage({
        id: assistantId,
        text: '',
        isUser: false,
        timestamp: new Date().toISOString(),
        status: 'sending',
        model: selectedModel,
      }));

      // Track AbortController for proper cancellation
      const controller = new AbortController();
      controllerMap.set(assistantId, controller);
      listenerApi.dispatch(setActiveAbortId(assistantId));
      const baseUrl = OLLAMA_BASE_URL;

      const startTime = Date.now();
      const baselinePromise = getSystemMetricsSnapshot();
      
      // Get model parameters from profile or fallback to chat settings
      const modelParams = currentConversationId ? devState.profiles[currentConversationId]?.modelParams : undefined;
      
      // Build Ollama options with parameter validation
      const maxTokens = modelParams?.maxTokens ?? chatSettings.maxTokens;
      const contextLength = modelParams?.numCtx ?? 2048;
      
      // Validate: context length should be >= max tokens to prevent issues
      const validatedNumCtx = Math.max(contextLength, maxTokens + 512); // Add buffer for prompt
      if (validatedNumCtx > contextLength) {
        console.warn(`Context length (${contextLength}) increased to ${validatedNumCtx} to accommodate max tokens (${maxTokens}) + prompt buffer`);
      }

      console.log(`🦙 Starting Ollama tool loop for ${selectedModel}`);

      // Set up orchestration context for tool execution feedback
      const orchestrationContext: ToolOrchestrationContext = {
        conversationId: currentConversationId || undefined,
        signal: controller.signal,
        onToolStart: (toolName, args) => {
          console.log(`🔧 Starting Ollama tool execution: ${toolName}`, args);
        },
        onToolComplete: (result) => {
          console.log(`✅ Ollama tool completed: ${result.name} (${result.durationMs}ms)`, result.result);
          
          // Add standardized tool result message to Redux state
          const toolMessage = createToolResultMessage(assistantId, result);
          listenerApi.dispatch(addMessage(toolMessage));
        },
        onToolError: (error) => {
          console.error(`❌ Ollama tool failed: ${error.name}`, error.message);
          
          // Add standardized tool error message to Redux state
          const errorMessage = createToolErrorMessage(assistantId, error.name, {
            message: error.message,
            details: error.details
          });
          listenerApi.dispatch(addMessage(errorMessage));
        }
      };

      try {
        // Use the orchestrated tool loop for proper multi-turn conversations with tools
        const result = await orchestrateOllamaToolLoop({
          baseUrl,
          model: selectedModel,
          messages: history,
          options: {
            // Core parameters
            temperature: modelParams?.temperature ?? chatSettings.temperature,
            num_predict: maxTokens,
            top_p: modelParams?.topP,
            top_k: modelParams?.topK,
            
            // Context and memory
            num_ctx: validatedNumCtx,
            
            // Repetition control
            repeat_last_n: modelParams?.repeatLastN,
            repeat_penalty: modelParams?.repeatPenalty,
            
            // Randomness and reproducibility  
            seed: modelParams?.seed,
            
            // Advanced sampling (only send if not default values to keep payload clean)
            ...(modelParams?.mirostat && modelParams.mirostat > 0 ? {
              mirostat: modelParams.mirostat,
              mirostat_eta: modelParams.mirostatEta,
              mirostat_tau: modelParams.mirostatTau,
            } : {}),
            ...(modelParams?.tfsZ && modelParams.tfsZ !== 1.0 ? { tfs_z: modelParams.tfsZ } : {}),
            ...(modelParams?.minP && modelParams.minP > 0 ? { min_p: modelParams.minP } : {}),
          },
          context: orchestrationContext,
          onDelta: (delta) => {
            listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
          },
          onMessage: (message) => {
            // Each complete message in the loop (assistant responses, tool continuation prompts)
            console.log(`📨 Ollama loop message:`, message.role, message.content.substring(0, 100));
          },
          maxTurns: 5, // Prevent infinite loops
        });

        console.log(`🎯 Ollama tool loop completed: ${result.totalTurns} turns, ${result.toolResults.length} tools executed`);

        // Capture timing and token metrics
        const responseTime = Date.now() - startTime;
        const tokens = 0; // TODO: Extract from Ollama summary when available
        
        Promise.all([baselinePromise, getSystemMetricsSnapshot()]).then(([baseline, post]) => {
          const cpu = post?.cpu_usage_percent;
          const memUsed = post?.mem_used_bytes;
          const rxDelta = baseline && post ? Math.max(0, post.net_total_received_bytes - baseline.net_total_received_bytes) : undefined;
          const txDelta = baseline && post ? Math.max(0, post.net_total_transmitted_bytes - baseline.net_total_transmitted_bytes) : undefined;

          listenerApi.dispatch(updateMessageMetrics({
            id: assistantId,
            tokens,
            responseTime,
            metrics: {
              cpuUsagePercent: cpu,
              memUsedBytes: memUsed,
              netRxBytes: rxDelta,
              netTxBytes: txDelta,
              toolExecutions: result.toolResults.length,
              conversationTurns: result.totalTurns,
            }
          }));
        });

        // Tool detection and execution (if any) - check for additional tool calls in response text
        const state = listenerApi.getState() as RootState;
        const fullText = state.chat.messages.find(m => m.id === assistantId)?.text || '';
        if (fullText) {
          const toolCalls = detectToolCalls(fullText);
          if (toolCalls && toolCalls.length > 0) {
            listenerApi.dispatch(setMessageToolCalls({ id: assistantId, toolCalls }));
            // Note: Ollama tool execution is handled by orchestration, but we still want to show detected calls in UI
          }
        }

        // Mark as completed and clear loading state
        listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
        listenerApi.dispatch(setLoading(false));
        listenerApi.dispatch(setActiveAbortId(null));
        controllerMap.delete(assistantId);

      } catch (error) {
        console.error('Ollama tool orchestration failed:', error);
        const errMsg = error instanceof Error ? error.message : 'Failed to stream from Ollama';
        listenerApi.dispatch(setMessageError({ id: assistantId, message: errMsg, details: extractErrorDetails(error) }));
        listenerApi.dispatch(setLoading(false));
        listenerApi.dispatch(setActiveAbortId(null));
        controllerMap.delete(assistantId);
      }

      // Stream completed or errored by this point; abort handle is cleared in onDone/onError
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Failed to send message';
      listenerApi.dispatch(setError(errMsg));
      // Mark the last assistant placeholder if exists; otherwise create a minimal assistant error
      const state = listenerApi.getState() as RootState;
      const lastMsg = [...state.chat.messages].reverse().find((m) => !m.isUser);
      if (lastMsg) {
        listenerApi.dispatch(setMessageError({ id: lastMsg.id, message: errMsg, details: extractErrorDetails(error) }));
      } else {
        listenerApi.dispatch(addMessage({
          id: `${message.id}-error`,
          text: `Error: ${errMsg}`,
          isUser: false,
          timestamp: new Date().toISOString(),
          status: 'failed',
          model: 'Error',
          errorDetails: extractErrorDetails(error),
        }));
      }
      // Ensure abort state is cleared on unexpected errors
      const abortId = state.chat.activeAbortId;
      if (abortId) {
        controllerMap.get(abortId)?.abort();
        controllerMap.delete(abortId);
        listenerApi.dispatch(setActiveAbortId(null));
      }
    } finally {
      listenerApi.dispatch(setLoading(false));
    }
  },
};

// Handle cancel action by aborting the current stream
export const cancelResponseListener = {
  actionCreator: cancelResponse,
  effect: async (_action: any, listenerApi: any) => {
    const state = listenerApi.getState() as RootState;
    const abortId = state.chat.activeAbortId;
    if (!abortId) return;
    // Abort the actual network request
    controllerMap.get(abortId)?.abort();
    controllerMap.delete(abortId);
    // Mark as failed and reset
    listenerApi.dispatch(updateMessageStatus({ id: abortId, status: 'failed' }));
    // Append a small system line indicating cancellation
    listenerApi.dispatch(addMessage({
      id: `${abortId}-canceled`,
      text: 'Generation canceled',
      isUser: false,
      timestamp: new Date().toISOString(),
      status: 'sent',
      model: 'System',
    }));
    listenerApi.dispatch(setActiveAbortId(null));
    listenerApi.dispatch(setLoading(false));
  }
};
