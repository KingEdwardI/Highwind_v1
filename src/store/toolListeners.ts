import { createListenerMiddleware } from '@reduxjs/toolkit';
import { invokeTool } from './toolSlice';
import { addMessage, appendToMessageText, updateMessageStatus, setMessageErrorDetails } from './chatSlice';
import { executeToolByName } from '../tools/executor';
import { requestPermission } from '../tools/permissionBridge';
import { getTool } from '../tools/registry';
import { logRun } from './devSlice';
import type { RootState } from './index';

export const toolListenerMiddleware = createListenerMiddleware();

toolListenerMiddleware.startListening({
  actionCreator: invokeTool,
  effect: async (action, listenerApi) => {
    const { id, name, args, initiatedBy } = action.payload;
    const state = listenerApi.getState() as RootState;
    const currentConversationId = state.chat.currentConversationId;

    if (!currentConversationId) {
      console.error('No current conversation for tool execution');
      return;
    }

    // Create a placeholder tool message
    listenerApi.dispatch(addMessage({
      id,
      text: '',
      isUser: initiatedBy === 'user',
      timestamp: new Date().toISOString(),
      status: 'sending',
      kind: 'tool',
    }));

    const controller = new AbortController();
    
    try {
      // Provide a minimal permission request handler via bridge
      const result = await executeToolByName(
        name, 
        args, 
        { signal: controller.signal, now: () => new Date() },
        currentConversationId,
        () => listenerApi.getState() as RootState,
        async (toolName: string) => {
          const tool = getTool(toolName);
          return requestPermission(toolName, tool?.description);
        }
      );
      
      // Log the run result
      listenerApi.dispatch(logRun({
        conversationId: currentConversationId,
        run: {
          name,
          ok: result.ok,
          ms: result.durationMs,
          ts: Date.now()
        }
      }));
      
      if (result.ok) {
        listenerApi.dispatch(appendToMessageText({ id, delta: `Tool ${name} → ${JSON.stringify(result.result)}` }));
        listenerApi.dispatch(updateMessageStatus({ id, status: 'sent' }));
        
        // Auto-continue: For assistant-initiated tools, trigger follow-up
        if (initiatedBy === 'assistant' && shouldAutoContinue(name, result.result)) {
          console.log(`🔄 Auto-continuing conversation after tool ${name}`);
          
          // Add a brief delay to let the UI update, then send follow-up
          setTimeout(() => {
            listenerApi.dispatch(addMessage({
              id: `auto-continue-${Date.now()}`,
              text: generateFollowUpMessage(name, result.result),
              isUser: true,
              timestamp: new Date().toISOString(),
              status: 'sending',
            }));
          }, 500);
        }
      } else {
        listenerApi.dispatch(appendToMessageText({ id, delta: `Tool ${name} error → ${result.error.message}` }));
        if (result.error.details) {
          listenerApi.dispatch(setMessageErrorDetails({ id, details: result.error.details }));
        }
        listenerApi.dispatch(updateMessageStatus({ id, status: 'failed' }));
      }
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Tool execution failed';
      listenerApi.dispatch(appendToMessageText({ id, delta: `Tool ${name} failed: ${errorMsg}` }));
      listenerApi.dispatch(setMessageErrorDetails({ id, details: { error: e instanceof Error ? { name: e.name, message: e.message, stack: e.stack } : e } }));
      listenerApi.dispatch(updateMessageStatus({ id, status: 'failed' }));
      
      // Log the failed run
      listenerApi.dispatch(logRun({
        conversationId: currentConversationId,
        run: {
          name,
          ok: false,
          ms: 0,
          ts: Date.now()
        }
      }));
    }
  }
});

/**
 * Determines if conversation should auto-continue after a tool execution
 * Now uses tool metadata instead of hardcoded names - SCALABLE! 🎯
 */
const shouldAutoContinue = (toolName: string, result: unknown): boolean => {
  const tool = getTool(toolName);
  
  if (!tool) return false;
  
  // Check explicit tool configuration first
  if (tool.autoContinue === 'never') return false;
  if (tool.autoContinue === true) return true;
  
  // Check conversation role
  if (tool.conversationRole === 'terminal') return false; // say, display, etc.
  if (tool.conversationRole === 'intermediate') return true; // fetch, transform, etc.
  
  // Skip if result is just acknowledgment
  if (typeof result === 'object' && result && 
      JSON.stringify(result).includes('tool was called')) {
    return false;
  }
  
  // Default heuristic: auto-continue if result has meaningful data
  if (tool.autoContinue === 'auto' || tool.autoContinue === undefined) {
    return Boolean(result && typeof result === 'object' && 
           Object.keys(result as Record<string, unknown>).length > 0);
  }
  
  return false;
};

/**
 * Generates a follow-up message to continue the conversation
 */
const generateFollowUpMessage = (toolName: string, result: unknown): string => {
  const resultSnippet = typeof result === 'string' 
    ? result.slice(0, 100) 
    : JSON.stringify(result).slice(0, 100);
    
  const followUps = [
    `The ${toolName} tool returned: ${resultSnippet}. What should I do with this information?`,
    `Got results from ${toolName}: ${resultSnippet}. How can I help you use this?`,
    `Tool ${toolName} completed with: ${resultSnippet}. What's the next step?`
  ];
  
  // Rotate through different follow-up styles
  const index = Date.now() % followUps.length;
  return followUps[index];
};


