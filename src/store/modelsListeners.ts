import { createListenerMiddleware } from '@reduxjs/toolkit';
import axios from 'axios';
import { requestOllamaModels, receiveOllamaModels, failOllamaModels, extractOllamaModelNames } from './modelsSlice.ts';

export const modelsListenerMiddleware = createListenerMiddleware();

modelsListenerMiddleware.startListening({
  actionCreator: requestOllamaModels,
  effect: async (_action, listenerApi) => {
    try {
      const { data } = await axios.get('http://localhost:11434/api/tags', { headers: { 'Accept': 'application/json' } });
      const names = extractOllamaModelNames(data);
      listenerApi.dispatch(receiveOllamaModels(names));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error fetching Ollama models';
      listenerApi.dispatch(failOllamaModels(message));
    }
  },
});


