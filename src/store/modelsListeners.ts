import { createListenerMiddleware } from '@reduxjs/toolkit';
import axios from 'axios';
import { requestOllamaModels, receiveOllamaModels, failOllamaModels, extractOllamaModelNames } from './modelsSlice.ts';
import { OLLAMA_BASE_URL } from '../lib/config';

export const modelsListenerMiddleware = createListenerMiddleware();

modelsListenerMiddleware.startListening({
  actionCreator: requestOllamaModels,
  effect: async (_action, listenerApi) => {
    try {
      const { data } = await axios.get(`${OLLAMA_BASE_URL}/api/tags`, { headers: { 'Accept': 'application/json' } });
      const names = extractOllamaModelNames(data);
      listenerApi.dispatch(receiveOllamaModels(names));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error fetching Ollama models';
      listenerApi.dispatch(failOllamaModels(message));
    }
  },
});


