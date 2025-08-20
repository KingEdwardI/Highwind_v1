import { describe, it, expect, beforeEach, vi } from 'vitest';
import { devSlice, setProfile, patchProfile, logRun, applyAsDefault, setToolEnabled, setToolPermission, markPermissionAsked, resetProfile, resetDefaults, updateDefaults, resetModelParams, updateModelParams, updateAllowlist } from '../devSlice';

describe('devSlice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initial state', () => {
    it('has expected default structure', () => {
      const initialState = devSlice.getInitialState();
      
      expect(initialState.profiles).toEqual({});
      expect(initialState.askedPermissions).toEqual({});
      expect(initialState.globalDefaults.defaults.permission).toBe('allow');
      expect(initialState.globalDefaults.defaults.timeoutMs).toBe(10000);
      expect(initialState.globalDefaults.modelParams.temperature).toBe(0.7);
      expect(initialState.globalDefaults.allowlist.domains).toEqual([]);
    });
  });

  describe('setProfile', () => {
    it('sets a complete profile for a conversation', () => {
      const initialState = devSlice.getInitialState();
      const profile = {
        enabledTools: { 'math.add': true, 'math.subtract': false },
        permissions: { 'math.add': 'deny' as const },
        defaults: { permission: 'ask' as const, timeoutMs: 5000 },
        modelParams: { temperature: 0.9 },
        allowlist: { domains: ['example.com'] },
        recentRuns: []
      };

      const action = setProfile({ conversationId: 'conv1', profile });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1).toEqual(profile);
      expect(newState.profiles.conv2).toBeUndefined(); // other conversations unchanged
    });
  });

  describe('patchProfile', () => {
    it('merges partial profile updates', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: {
            enabledTools: { 'math.add': true },
            permissions: { 'math.add': 'allow' as const },
            defaults: { permission: 'allow' as const, timeoutMs: 10000 },
            modelParams: { temperature: 0.7 },
            allowlist: { domains: [] },
            recentRuns: []
          }
        }
      };

      const patch = {
        enabledTools: { 'math.subtract': false },
        modelParams: { temperature: 0.9 }
      };

      const action = patchProfile({ conversationId: 'conv1', patch });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.enabledTools).toEqual({
        'math.add': true,
        'math.subtract': false
      });
      expect(newState.profiles.conv1.modelParams.temperature).toBe(0.9);
      expect(newState.profiles.conv1.permissions).toEqual({ 'math.add': 'allow' }); // unchanged
    });

    it('creates profile if conversation does not exist', () => {
      const initialState = devSlice.getInitialState();
      const patch = { enabledTools: { 'math.add': true } };

      const action = patchProfile({ conversationId: 'conv1', patch });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.enabledTools['math.add']).toBe(true);
      expect(newState.profiles.conv1.defaults.permission).toBe('allow'); // default values
    });
  });

  describe('logRun', () => {
    it('adds run to recent runs and maintains max 10 entries', () => {
      const baseState = devSlice.getInitialState();
      const existingRuns = Array.from({ length: 10 }, (_, i) => ({
        ts: Date.now() - i * 1000,
        name: `tool${i}`,
        ok: true,
        ms: 100
      }));
      
      const initialState = {
        ...baseState,
        profiles: {
          conv1: {
            ...baseState.globalDefaults,
            recentRuns: existingRuns
          }
        }
      };

      const newRun = {
        ts: Date.now(),
        name: 'newTool',
        ok: false,
        ms: 200
      };

      const action = logRun({ conversationId: 'conv1', run: newRun });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.recentRuns).toHaveLength(10);
      expect(newState.profiles.conv1.recentRuns[9]).toEqual(newRun);
      expect(newState.profiles.conv1.recentRuns[0].name).toBe('tool1'); // oldest removed
    });

    it('creates profile if conversation does not exist', () => {
      const initialState = devSlice.getInitialState();
      const run = { ts: Date.now(), name: 'tool1', ok: true, ms: 100 };

      const action = logRun({ conversationId: 'conv1', run });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.recentRuns).toHaveLength(1);
      expect(newState.profiles.conv1.recentRuns[0]).toEqual(run);
    });
  });

  describe('setToolEnabled', () => {
    it('sets tool enabled state', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: { ...baseState.globalDefaults }
        }
      };

      const action = setToolEnabled({ conversationId: 'conv1', toolName: 'math.add', enabled: false });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.enabledTools['math.add']).toBe(false);
    });
  });

  describe('setToolPermission', () => {
    it('sets tool permission', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: { ...baseState.globalDefaults }
        }
      };

      const action = setToolPermission({ conversationId: 'conv1', toolName: 'math.add', permission: 'deny' });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.permissions['math.add']).toBe('deny');
    });
  });

  describe('markPermissionAsked', () => {
    it('marks permission as asked for conversation', () => {
      const initialState = devSlice.getInitialState();

      const action = markPermissionAsked({ conversationId: 'conv1', toolName: 'math.add' });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.askedPermissions.conv1['math.add']).toBe(true);
    });

    it('creates conversation entry if it does not exist', () => {
      const initialState = devSlice.getInitialState();

      const action = markPermissionAsked({ conversationId: 'conv1', toolName: 'math.add' });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.askedPermissions.conv1).toBeDefined();
      expect(newState.askedPermissions.conv1['math.add']).toBe(true);
    });
  });

  describe('resetProfile', () => {
    it('resets profile to defaults and clears asked permissions', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: {
            ...baseState.globalDefaults,
            enabledTools: { 'math.add': false },
            permissions: { 'math.add': 'deny' }
          }
        },
        askedPermissions: {
          conv1: { 'math.add': true }
        }
      };

      const action = resetProfile('conv1');
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.enabledTools).toEqual({});
      expect(newState.profiles.conv1.permissions).toEqual({});
      expect(newState.askedPermissions.conv1).toBeUndefined();
    });
  });

  describe('applyAsDefault', () => {
    it('sets global defaults', () => {
      const initialState = devSlice.getInitialState();
      const newDefaults = {
        ...initialState.globalDefaults,
        defaults: { permission: 'deny' as const, timeoutMs: 5000 }
      };

      const action = applyAsDefault(newDefaults);
      const newState = devSlice.reducer(initialState, action);

      expect(newState.globalDefaults.defaults.permission).toBe('deny');
      expect(newState.globalDefaults.defaults.timeoutMs).toBe(5000);
    });
  });

  describe('updateDefaults', () => {
    it('updates conversation defaults', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: { ...baseState.globalDefaults }
        }
      };

      const action = updateDefaults({ 
        conversationId: 'conv1', 
        defaults: { permission: 'ask' as const, timeoutMs: 5000 }
      });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.defaults.permission).toBe('ask');
      expect(newState.profiles.conv1.defaults.timeoutMs).toBe(5000);
    });
  });

  describe('updateModelParams', () => {
    it('updates conversation model parameters', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: { ...baseState.globalDefaults }
        }
      };

      const action = updateModelParams({ 
        conversationId: 'conv1', 
        modelParams: { temperature: 0.9, maxTokens: 4096 }
      });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.modelParams.temperature).toBe(0.9);
      expect(newState.profiles.conv1.modelParams.maxTokens).toBe(4096);
      expect(newState.profiles.conv1.modelParams.topP).toBe(0.9); // unchanged
    });
  });

  describe('updateAllowlist', () => {
    it('updates conversation allowlist', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        profiles: {
          conv1: { ...baseState.globalDefaults }
        }
      };

      const action = updateAllowlist({ 
        conversationId: 'conv1', 
        domains: ['example.com', 'api.openai.com']
      });
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.allowlist.domains).toEqual(['example.com', 'api.openai.com']);
    });
  });

  describe('resetDefaults', () => {
    it('resets conversation defaults to global defaults', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        globalDefaults: {
          ...baseState.globalDefaults,
          defaults: { ...baseState.globalDefaults.defaults, permission: 'deny' as const, timeoutMs: 5000 }
        },
        profiles: {
          conv1: { 
            ...baseState.globalDefaults,
            defaults: { permission: 'ask' as const, timeoutMs: 10000 }
          }
        }
      };

      const action = resetDefaults('conv1');
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.defaults.permission).toBe('deny');
      expect(newState.profiles.conv1.defaults.timeoutMs).toBe(5000);
    });
  });

  describe('resetModelParams', () => {
    it('resets conversation model params to global defaults', () => {
      const baseState = devSlice.getInitialState();
      const initialState = {
        ...baseState,
        globalDefaults: {
          ...baseState.globalDefaults,
          modelParams: { ...baseState.globalDefaults.modelParams, temperature: 0.9 }
        },
        profiles: {
          conv1: { 
            ...baseState.globalDefaults,
            modelParams: { temperature: 0.5, maxTokens: 4096, topP: 0.9, topK: 40 }
          }
        }
      };

      const action = resetModelParams('conv1');
      const newState = devSlice.reducer(initialState, action);

      expect(newState.profiles.conv1.modelParams.temperature).toBe(0.9);
      expect(newState.profiles.conv1.modelParams.maxTokens).toBe(2048); // global default
    });
  });
});
