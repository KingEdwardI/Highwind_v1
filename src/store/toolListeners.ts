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


