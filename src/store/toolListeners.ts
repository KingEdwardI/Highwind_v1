import { createListenerMiddleware } from '@reduxjs/toolkit';
import { invokeTool } from './toolSlice';
import { addMessage, appendToMessageText, updateMessageStatus, setMessageErrorDetails } from './chatSlice';
import { executeToolByName } from '../tools/executor';

export const toolListenerMiddleware = createListenerMiddleware();

toolListenerMiddleware.startListening({
  actionCreator: invokeTool,
  effect: async (action, listenerApi) => {
    const { id, name, args } = action.payload;

    // Create a placeholder tool message
    listenerApi.dispatch(addMessage({
      id,
      text: '',
      isUser: false,
      timestamp: new Date().toISOString(),
      status: 'sending',
      kind: 'tool',
    }));

    const controller = new AbortController();
    try {
      const result = await executeToolByName(name, args, { signal: controller.signal, now: () => new Date() });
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
    }
  }
});


