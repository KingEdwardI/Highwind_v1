import { describe, it, expect, beforeEach } from 'vitest';
import { modelsSlice, groupOllamaModels, extractOllamaModelNames } from '../modelsSlice';
import type { ModelsState } from '../modelsSlice';

describe('modelsSlice', () => {
  let initialState: ModelsState;

  beforeEach(() => {
    initialState = {
      ollamaModels: [],
      isLoading: false,
      error: null,
    };
  });

  describe('reducers', () => {
    it('requestOllamaModels sets loading state', () => {
      const newState = modelsSlice.reducer(initialState, modelsSlice.actions.requestOllamaModels());
      
      expect(newState.isLoading).toBe(true);
      expect(newState.error).toBeNull();
    });

    it('receiveOllamaModels updates models and clears loading', () => {
      const models = ['llama2', 'mistral', 'gemma'];
      const newState = modelsSlice.reducer(initialState, modelsSlice.actions.receiveOllamaModels(models));
      
      expect(newState.ollamaModels).toEqual(models);
      expect(newState.isLoading).toBe(false);
      expect(newState.error).toBeNull();
    });

    it('failOllamaModels sets error and clears loading', () => {
      const error = 'Failed to fetch models';
      const newState = modelsSlice.reducer(initialState, modelsSlice.actions.failOllamaModels(error));
      
      expect(newState.error).toBe(error);
      expect(newState.isLoading).toBe(false);
    });

    it('setOllamaModels directly sets models', () => {
      const models = ['llama2', 'mistral'];
      const newState = modelsSlice.reducer(initialState, modelsSlice.actions.setOllamaModels(models));
      
      expect(newState.ollamaModels).toEqual(models);
      expect(newState.error).toBeNull();
    });
  });

  describe('groupOllamaModels', () => {
    it('groups Llama family models', () => {
      const models = ['llama2', 'llama2:7b', 'dolphin-phi', 'llama2:13b'];
      const groups = groupOllamaModels(models);
      
      const llamaGroup = groups.find(g => g.name === 'Llama');
      expect(llamaGroup).toBeDefined();
      expect(llamaGroup!.models).toEqual(['dolphin-phi', 'llama2', 'llama2:13b', 'llama2:7b']);
    });

    it('groups Mistral family models', () => {
      const models = ['mistral', 'mixtral:8x7b', 'mistral:7b'];
      const groups = groupOllamaModels(models);
      
      const mistralGroup = groups.find(g => g.name === 'Mistral');
      expect(mistralGroup).toBeDefined();
      // Models are sorted alphabetically within each group
      expect(mistralGroup!.models).toEqual(['mistral', 'mistral:7b', 'mixtral:8x7b']);
    });

    it('groups Gemma family models', () => {
      const models = ['gemma:2b', 'gemma:7b', 'gemma:2b-it'];
      const groups = groupOllamaModels(models);
      
      const gemmaGroup = groups.find(g => g.name === 'Gemma');
      expect(gemmaGroup).toBeDefined();
      expect(gemmaGroup!.models).toEqual(['gemma:2b', 'gemma:2b-it', 'gemma:7b']);
    });

    it('groups Qwen family models', () => {
      const models = ['qwen:7b', 'qwen2:7b', 'qwen2.5:7b', 'qwen2.5vl:7b'];
      const groups = groupOllamaModels(models);
      
      const qwenGroup = groups.find(g => g.name === 'Qwen');
      expect(qwenGroup).toBeDefined();
      // qwen2.5vl:7b is caught by Qwen family condition, models are sorted alphabetically
      expect(qwenGroup!.models).toEqual(['qwen2.5:7b', 'qwen2.5vl:7b', 'qwen2:7b', 'qwen:7b']);
    });

    it('groups Vision models', () => {
      const models = ['llava:7b', 'qwen2.5vl:7b', 'vision-model'];
      const groups = groupOllamaModels(models);
      
      const visionGroup = groups.find(g => g.name === 'Vision Models');
      expect(visionGroup).toBeDefined();
      // Note: qwen2.5vl:7b is caught by Qwen family condition first
      expect(visionGroup!.models).toEqual(['llava:7b', 'vision-model']);
    });

    it('groups Small models', () => {
      const models = ['smollm:1b', 'tinyllama:1b', 'phi:2.7b', 'olmo:1b'];
      const groups = groupOllamaModels(models);
      
      const smallGroup = groups.find(g => g.name === 'Small Models');
      expect(smallGroup).toBeDefined();
      // Note: tinyllama:1b is caught by Llama family condition first
      expect(smallGroup!.models).toEqual(['olmo:1b', 'phi:2.7b', 'smollm:1b']);
    });

    it('puts unknown models in Other group', () => {
      const models = ['unknown-model', 'custom:7b', 'test-model'];
      const groups = groupOllamaModels(models);
      
      const otherGroup = groups.find(g => g.name === 'Other');
      expect(otherGroup).toBeDefined();
      expect(otherGroup!.models).toEqual(['custom:7b', 'test-model', 'unknown-model']);
    });

    it('returns only non-empty groups', () => {
      const models = ['llama2', 'mistral'];
      const groups = groupOllamaModels(models);
      
      expect(groups).toHaveLength(2);
      expect(groups.map(g => g.name)).toEqual(['Llama', 'Mistral']);
    });

    it('sorts groups alphabetically', () => {
      const models = ['gemma:7b', 'llama2:7b', 'mistral:7b'];
      const groups = groupOllamaModels(models);
      
      expect(groups.map(g => g.name)).toEqual(['Gemma', 'Llama', 'Mistral']);
    });

    it('handles empty input', () => {
      const groups = groupOllamaModels([]);
      expect(groups).toHaveLength(0);
    });

    it('handles case-insensitive matching', () => {
      const models = ['LLAMA2', 'MiStRaL', 'GEMMA'];
      const groups = groupOllamaModels(models);
      
      expect(groups).toHaveLength(3);
      expect(groups.find(g => g.name === 'Llama')?.models).toContain('LLAMA2');
      expect(groups.find(g => g.name === 'Mistral')?.models).toContain('MiStRaL');
      expect(groups.find(g => g.name === 'Gemma')?.models).toContain('GEMMA');
    });
  });

  describe('extractOllamaModelNames', () => {
    it('extracts model names from valid data', () => {
      const data = {
        models: [
          { model: 'llama2:7b' },
          { model: 'mistral:7b' },
          { name: 'gemma:2b' }
        ]
      };
      
      const names = extractOllamaModelNames(data);
      expect(names).toEqual(['llama2:7b', 'mistral:7b', 'gemma:2b']);
    });

    it('prefers model field over name field', () => {
      const data = {
        models: [
          { model: 'llama2:7b', name: 'different-name' }
        ]
      };
      
      const names = extractOllamaModelNames(data);
      expect(names).toEqual(['llama2:7b']);
    });

    it('falls back to name field when model field is missing', () => {
      const data = {
        models: [
          { name: 'llama2:7b' },
          { other: 'field' }
        ]
      };
      
      const names = extractOllamaModelNames(data);
      expect(names).toEqual(['llama2:7b']);
    });

    it('deduplicates model names while preserving order', () => {
      const data = {
        models: [
          { model: 'llama2:7b' },
          { model: 'llama2:7b' },
          { model: 'mistral:7b' },
          { model: 'llama2:7b' }
        ]
      };
      
      const names = extractOllamaModelNames(data);
      expect(names).toEqual(['llama2:7b', 'mistral:7b']);
    });

    it('handles invalid data gracefully', () => {
      expect(extractOllamaModelNames(null)).toEqual([]);
      expect(extractOllamaModelNames(undefined)).toEqual([]);
      expect(extractOllamaModelNames('string')).toEqual([]);
      expect(extractOllamaModelNames([])).toEqual([]);
    });

    it('handles missing models field', () => {
      const data = { other: 'field' };
      const names = extractOllamaModelNames(data);
      expect(names).toEqual([]);
    });

    it('handles non-array models field', () => {
      const data = { models: 'not-an-array' };
      const names = extractOllamaModelNames(data);
      expect(names).toEqual([]);
    });

    it('handles models with invalid entries', () => {
      const data = {
        models: [
          { model: 'llama2:7b' },
          null,
          undefined,
          'string',
          42,
          { other: 'field' },
          { model: 'mistral:7b' }
        ]
      };
      
      const names = extractOllamaModelNames(data);
      expect(names).toEqual(['llama2:7b', 'mistral:7b']);
    });
  });
});
