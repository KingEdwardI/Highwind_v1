import { describe, it, expect } from 'vitest';
import { toolSlice, invokeTool } from '../toolSlice';

describe('toolSlice', () => {
  describe('initial state', () => {
    it('has empty initial state', () => {
      const initialState = toolSlice.getInitialState();
      expect(initialState).toEqual({});
    });
  });

  describe('invokeTool action', () => {
    it('creates action with correct type and payload', () => {
      const toolInvocation = {
        id: 'tool-123',
        name: 'math.add',
        args: { a: 1, b: 2 },
        timestamp: '2024-01-01T00:00:00.000Z',
        initiatedBy: 'user' as const
      };

      const action = invokeTool(toolInvocation);
      
      expect(action.type).toBe('tools/invokeTool');
      expect(action.payload).toEqual(toolInvocation);
    });

    it('creates action without optional fields', () => {
      const toolInvocation = {
        id: 'tool-456',
        name: 'echo',
        args: 'hello',
        timestamp: '2024-01-01T00:00:00.000Z'
      };

      const action = invokeTool(toolInvocation);
      
      expect(action.type).toBe('tools/invokeTool');
      expect(action.payload).toEqual(toolInvocation);
      expect(action.payload.initiatedBy).toBeUndefined();
    });
  });

  describe('reducer', () => {
    it('does not modify state for invokeTool action (effects-only)', () => {
      const initialState = toolSlice.getInitialState();
      const action = invokeTool({
        id: 'tool-789',
        name: 'test',
        args: {},
        timestamp: '2024-01-01T00:00:00.000Z'
      });

      const newState = toolSlice.reducer(initialState, action);
      
      expect(newState).toEqual(initialState);
      expect(newState).toBe(initialState); // Reference equality - no change
    });

    it('ignores unknown actions', () => {
      const initialState = toolSlice.getInitialState();
      const unknownAction = { type: 'unknown/action', payload: {} };

      const newState = toolSlice.reducer(initialState, unknownAction);
      
      expect(newState).toEqual(initialState);
    });
  });
});
