import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { invokeTool } from '../toolSlice';

// Simple test focused on the action creator and basic middleware setup
describe('toolListeners', () => {
  let store: ReturnType<typeof configureStore>;

  beforeEach(() => {
    // Create a minimal store to test action dispatching
    store = configureStore({
      reducer: {
        chat: (state = { 
          currentConversationId: 'conv-123',
          messages: []
        }, action: any) => {
          switch (action.type) {
            case 'chat/addMessage':
              return {
                ...state,
                messages: [...state.messages, action.payload]
              };
            default:
              return state;
          }
        },
        tools: (state = {}, action: any) => state
      }
    });
  });

  describe('invokeTool action integration', () => {
    it('dispatches invokeTool action without errors', () => {
      const toolInvocation = {
        id: 'tool-123',
        name: 'math.add',
        args: { a: 2, b: 3 },
        timestamp: '2024-01-01T00:00:00.000Z',
        initiatedBy: 'user' as const
      };

      // Should not throw when dispatching
      expect(() => {
        store.dispatch(invokeTool(toolInvocation));
      }).not.toThrow();
    });

    it('handles tool invocation with minimal args', () => {
      const toolInvocation = {
        id: 'tool-456',
        name: 'echo',
        args: 'hello',
        timestamp: '2024-01-01T00:00:00.000Z'
      };

      expect(() => {
        store.dispatch(invokeTool(toolInvocation));
      }).not.toThrow();
    });

    it('handles tool invocation with complex args', () => {
      const toolInvocation = {
        id: 'tool-789',
        name: 'complex.tool',
        args: {
          nested: { data: true },
          array: [1, 2, 3],
          string: 'test'
        },
        timestamp: '2024-01-01T00:00:00.000Z',
        initiatedBy: 'assistant' as const
      };

      expect(() => {
        store.dispatch(invokeTool(toolInvocation));
      }).not.toThrow();
    });

    it('preserves store state when dispatching tool actions', () => {
      const initialState = store.getState();
      
      store.dispatch(invokeTool({
        id: 'tool-state-test',
        name: 'test.tool',
        args: {},
        timestamp: '2024-01-01T00:00:00.000Z'
      }));

      const newState = store.getState();
      
      // Chat state should be unchanged by tool invocation alone
      expect(newState.chat.currentConversationId).toBe(initialState.chat.currentConversationId);
      expect(newState.chat.messages).toEqual(initialState.chat.messages);
    });
  });

  describe('action payload validation', () => {
    it('creates valid action payloads', () => {
      const toolInvocation = {
        id: 'validation-test',
        name: 'validate.tool',
        args: { test: true },
        timestamp: '2024-01-01T00:00:00.000Z',
        initiatedBy: 'user' as const
      };

      const action = invokeTool(toolInvocation);
      
      expect(action.type).toBe('tools/invokeTool');
      expect(action.payload).toEqual(toolInvocation);
      expect(action.payload.id).toBe('validation-test');
      expect(action.payload.name).toBe('validate.tool');
      expect(action.payload.args).toEqual({ test: true });
      expect(action.payload.initiatedBy).toBe('user');
    });

    it('handles missing optional fields', () => {
      const toolInvocation = {
        id: 'optional-test',
        name: 'optional.tool',
        args: null,
        timestamp: '2024-01-01T00:00:00.000Z'
        // initiatedBy is optional
      };

      const action = invokeTool(toolInvocation);
      
      expect(action.payload.initiatedBy).toBeUndefined();
      expect(action.payload.args).toBeNull();
    });

    it('handles different argument types', () => {
      const testCases = [
        { args: 'string' },
        { args: 42 },
        { args: true },
        { args: null },
        { args: undefined },
        { args: [] },
        { args: {} },
        { args: { complex: { nested: 'object' } } }
      ];

      testCases.forEach((testCase, index) => {
        const action = invokeTool({
          id: `args-test-${index}`,
          name: 'args.test',
          args: testCase.args,
          timestamp: '2024-01-01T00:00:00.000Z'
        });

        expect(action.payload.args).toEqual(testCase.args);
      });
    });
  });

  describe('error handling', () => {
    it('handles malformed tool invocations gracefully', () => {
      // These should not crash the store
      const malformedCases = [
        {
          id: '',
          name: 'empty.id',
          args: {},
          timestamp: '2024-01-01T00:00:00.000Z'
        },
        {
          id: 'test',
          name: '',
          args: {},
          timestamp: '2024-01-01T00:00:00.000Z'
        }
      ];

      malformedCases.forEach(testCase => {
        expect(() => {
          store.dispatch(invokeTool(testCase));
        }).not.toThrow();
      });
    });
  });
});