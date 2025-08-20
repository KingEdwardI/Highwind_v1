import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import { modelsListenerMiddleware } from '../modelsListeners';
import { modelsSlice, requestOllamaModels, receiveOllamaModels, failOllamaModels } from '../modelsSlice';
import { OLLAMA_BASE_URL } from '../../lib/config';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('modelsListeners', () => {
  let store: ReturnType<typeof createTestStore>;

  const createTestStore = () => {
    return configureStore({
      reducer: {
        models: modelsSlice.reducer,
      },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(modelsListenerMiddleware.middleware),
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    store = createTestStore();
  });

  describe('requestOllamaModels listener', () => {
    it('fetches models successfully and dispatches receiveOllamaModels', async () => {
      const mockData = {
        models: [
          { name: 'llama2:7b', modified_at: '2024-01-01T00:00:00Z' },
          { name: 'mistral:7b', modified_at: '2024-01-01T00:00:00Z' },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockData });

      // Dispatch the action that triggers the listener
      store.dispatch(requestOllamaModels());

      // Wait for the async effect to complete
      await vi.waitFor(() => {
        const state = store.getState();
        expect(state.models.isLoading).toBe(false);
        expect(state.models.error).toBe(null);
      });

      // Verify axios was called correctly
      expect(mockedAxios.get).toHaveBeenCalledWith(
        `${OLLAMA_BASE_URL}/api/tags`,
        { headers: { 'Accept': 'application/json' } }
      );

      // Verify the success action was dispatched
      const actions = store.getState().models;
      expect(actions.ollamaModels).toEqual(['llama2:7b', 'mistral:7b']);
    });

    it('handles network errors and dispatches failOllamaModels', async () => {
      const errorMessage = 'Network error';
      mockedAxios.get.mockRejectedValueOnce(new Error(errorMessage));

      // Dispatch the action that triggers the listener
      store.dispatch(requestOllamaModels());

      // Wait for the async effect to complete
      await vi.waitFor(() => {
        const state = store.getState();
        expect(state.models.isLoading).toBe(false);
        expect(state.models.error).toBe(errorMessage);
      });

      // Verify the error action was dispatched
      const state = store.getState();
      expect(state.models.error).toBe(errorMessage);
      expect(state.models.ollamaModels).toEqual([]);
    });

    it('handles unknown errors gracefully', async () => {
      mockedAxios.get.mockRejectedValueOnce('Unknown error');

      // Dispatch the action that triggers the listener
      store.dispatch(requestOllamaModels());

      // Wait for the async effect to complete
      await vi.waitFor(() => {
        const state = store.getState();
        expect(state.models.isLoading).toBe(false);
        expect(state.models.error).toBe('Unknown error fetching Ollama models');
      });

      // Verify the error action was dispatched with default message
      const state = store.getState();
      expect(state.models.error).toBe('Unknown error fetching Ollama models');
    });
  });
});
