// Message-related listeners - streaming, tool calls, and message handling

import { addMessage, updateMessageStatus, updateMessageMetrics, setLoading, setError, appendToMessageText, setActiveAbortId, cancelResponse, pushRawChunk, createConversation, setMessageError, setMessageToolCalls } from '../chatSlice';
import { chatStream, OllamaMessage } from '../../lib/ollama';
import { openaiChatStream, toOpenAIMessages } from '../../lib/openai';
import { anthropicChatStream, toAnthropicMessages } from '../../lib/anthropic';
import { listOpenAITools, getOriginalToolName } from '../../tools/providerAdapters/openai';
import { executeToolViaMcp } from '../../tools/mcpBridge';

// import { listToolDefs } from '../../tools/registry';
// import { buildOllamaToolingSystemPrompt } from '../../tools/providerAdapters/ollama';
import { detectToolCalls } from '../../lib/toolCall';
import { invokeTool } from '../toolSlice';
import { OLLAMA_BASE_URL } from '../../lib/config';
import type { RootState } from '../index';
import { controllerMap, extractErrorDetails, getSystemMetricsSnapshot } from './shared';
import { filterValidMessages, toOllamaMessage, hasItems, isOpenAIModel, isAnthropicModel } from '../../lib/ramda-utils';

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

      // Handle OpenAI models separately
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

        // Get available tools for OpenAI
        const tools = listOpenAITools();

        console.log('tools', tools)
        await openaiChatStream({
          apiKey: openaiApiKey,
          model: selectedModel,
          messages: openaiHistory,
          tools,
          tool_choice: tools.length > 0 ? 'auto' : undefined,
          options: {
            temperature: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.temperature ?? chatSettings.temperature : chatSettings.temperature,
            max_tokens: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.maxTokens ?? chatSettings.maxTokens : chatSettings.maxTokens,
            top_p: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.topP : undefined,
            frequency_penalty: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.frequencyPenalty ?? 0.0 : 0.0,
            presence_penalty: currentConversationId ? devState.profiles[currentConversationId]?.modelParams?.presencePenalty ?? 0.0 : 0.0,
          },
          signal: controller.signal,
          onDelta: (delta) => {
            listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
          },
          onToolCall: async (call) => {
            try {
              // Parse arguments safely
              const args = call.arguments ? JSON.parse(call.arguments) : {};
              const originalName = getOriginalToolName(call.name);
              
              // Execute tool via MCP
              const result = await executeToolViaMcp(originalName, args, { conversationId: currentConversationId || undefined });
              
              // Create a tool result message to append to the conversation
              if (result.ok) {
                listenerApi.dispatch(addMessage({
                  id: `${assistantId}-tool-result-${call.id}`,
                  text: `**Tool Result (${originalName}):**\n\`\`\`json\n${JSON.stringify(result.result, null, 2)}\n\`\`\``,
                  isUser: false,
                  timestamp: new Date().toISOString(),
                  status: 'sent',
                  model: 'Tool',
                  // Store as a single-item toolCalls array for compatibility with Message type
                  toolCalls: [{
                    id: call.id,
                    name: originalName,
                    args,
                    result: result.result,
                    durationMs: result.durationMs
                  }]
                }));
              } else {
                listenerApi.dispatch(addMessage({
                  id: `${assistantId}-tool-error-${call.id}`,
                  text: `**Tool Error (${originalName}):**\n${result.error.message}`,
                  isUser: false,
                  timestamp: new Date().toISOString(),
                  status: 'failed',
                  model: 'Tool',
                  toolCalls: [{
                    id: call.id,
                    name: originalName,
                    args,
                    error: result.error,
                    durationMs: result.durationMs
                  }]
                }));
              }
            } catch (error) {
              console.error('Tool execution failed:', error);
              listenerApi.dispatch(addMessage({
                id: `${assistantId}-tool-error-${call.id}`,
                text: `**Tool Error (${getOriginalToolName(call.name)}):**\n${error instanceof Error ? error.message : 'Unknown error'}`,
                isUser: false,
                timestamp: new Date().toISOString(),
                status: 'failed',
                model: 'Tool'
              }));
            }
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
                provider: 'openai',
                chunkCount,
                last: lastRaw ?? null,
                summary,
                functionCalls: summary.functionCalls, // Track native OpenAI function calls for x-ray
              }}));
            }
            
            // Capture timing and token metrics
            const responseTime = Date.now() - startTime;
            const tokens = summary.completionTokens || 0;
            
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
            listenerApi.dispatch(setMessageError({ id: assistantId, message: 'OpenAI request failed', details: errorDetails }));
            listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'failed' }));
            listenerApi.dispatch(setLoading(false));
            listenerApi.dispatch(setActiveAbortId(null));
            controllerMap.delete(assistantId);
          },
        });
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

      // System prompt is handled by conversation creation and existing messages
      const history: OllamaMessage[] = filterValidMessages(messages).map(toOllamaMessage);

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
      // Expose abort handle immediately for cancel to work
      controllerMap.set(assistantId, controller);
      listenerApi.dispatch(setActiveAbortId(assistantId));
      const baseUrl = OLLAMA_BASE_URL;

      let lastRaw: unknown = null;
      let lineCount = 0;
      const startTime = Date.now();
      // Kick off baseline metrics capture without blocking stream start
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

      await chatStream({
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
        signal: controller.signal,
        onDelta: (delta) => {
          listenerApi.dispatch(appendToMessageText({ id: assistantId, delta }));
        },
        onRawLine: (obj) => {
          lastRaw = obj;
          lineCount += 1;
          // Only store raw chunks if the setting is enabled
          if (state.settings?.settings?.chat?.storeRawChunks) {
            listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: obj }));
          }
        },
        onDone: (summary) => {
          // Push a final aggregate chunk summarizing the stream (only if raw chunks are enabled)
          if (state.settings?.settings?.chat?.storeRawChunks) {
            listenerApi.dispatch(pushRawChunk({ id: assistantId, chunk: {
              aggregate: true,
              provider: 'ollama',
              lineCount,
              last: lastRaw ?? null,
              summary,
            }}));
          }
          
          // Capture timing and token metrics
          const responseTime = Date.now() - startTime;
          const tokens = summary.evalCount || 0;
          // Capture post-stream system metrics and compute deltas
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
          
          // If the assistant emitted any tool calls, dispatch them now
          const stateNow = listenerApi.getState() as RootState;
          const assistantMsg = stateNow.chat.messages.find((m) => m.id === assistantId);
          const text: string = assistantMsg?.text || '';
          
          // Use comprehensive parser - try both text and any structured response data
          const calls = detectToolCalls({
            text,
            // Future: also pass response object from OpenAI API calls
            toolCalls: [],
            response: null
          });

          if (hasItems(calls)) {
            // Store detected tool calls on the assistant message for persistence/inspection
            listenerApi.dispatch(setMessageToolCalls({ id: assistantId, toolCalls: calls }));
            console.log(`🔧 Detected ${calls.length} tool calls from ${selectedModel}:`, calls.map(c => `${c.name} (${c.format})`));
            console.log('📝 Full tool call details:', calls);
            let seq = 0;
            for (const call of calls) {
              const toolMsgId = `${assistantId}:tool:${call.name}:${Date.now()}:${seq++}`;
              listenerApi.dispatch(invokeTool({
                id: toolMsgId,
                name: call.name,
                args: call.args,
                timestamp: new Date().toISOString(),
                initiatedBy: 'assistant',
              }));
            }
          }

          listenerApi.dispatch(updateMessageStatus({ id: assistantId, status: 'sent' }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        },
        onError: (err) => {
          const errMsg = err instanceof Error ? err.message : 'Failed to stream from Ollama';
          listenerApi.dispatch(setError(errMsg));
          // Mark the placeholder assistant message as failed with details (avoid double message)
          listenerApi.dispatch(setMessageError({ id: assistantId, message: errMsg, details: extractErrorDetails(err) }));
          listenerApi.dispatch(setLoading(false));
          listenerApi.dispatch(setActiveAbortId(null));
          controllerMap.delete(assistantId);
        }
      });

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
