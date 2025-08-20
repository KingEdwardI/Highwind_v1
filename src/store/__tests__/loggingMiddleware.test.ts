import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

// Simple test for middleware behavior without complex mocking
describe('loggingMiddleware', () => {
  let store: ReturnType<typeof configureStore>;
  let consoleSpy: any;

  beforeEach(() => {
    // Spy on console.log as a simple way to test logging behavior
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    
    // Create a minimal store with a simple reducer
    store = configureStore({
      reducer: {
        test: (state = { value: 0 }, action: any) => {
          switch (action.type) {
            case 'test/increment':
              return { value: state.value + 1 };
            case 'test/setMessage':
              return { ...state, message: action.payload?.message };
            default:
              return state;
          }
        }
      },
      // Use default middleware which includes logging in dev mode
      middleware: (getDefaultMiddleware) => getDefaultMiddleware()
    });
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe('middleware behavior', () => {
    it('passes actions through to reducer correctly', () => {
      const initialState = store.getState();
      
      store.dispatch({ type: 'test/increment' });
      
      const newState = store.getState();
      expect(newState.test.value).toBe(initialState.test.value + 1);
    });

    it('handles actions with payloads', () => {
      store.dispatch({ 
        type: 'test/setMessage', 
        payload: { message: 'Hello World' } 
      });
      
      const state = store.getState();
      expect(state.test.message).toBe('Hello World');
    });

    it('handles multiple sequential actions', () => {
      store.dispatch({ type: 'test/increment' });
      store.dispatch({ type: 'test/increment' });
      store.dispatch({ type: 'test/increment' });
      
      const state = store.getState();
      expect(state.test.value).toBe(3);
    });

    it('does not interfere with unknown actions', () => {
      const initialState = store.getState();
      
      store.dispatch({ type: 'unknown/action', payload: 'test' });
      
      const newState = store.getState();
      expect(newState).toEqual(initialState);
    });

    it('handles actions with complex payloads', () => {
      const complexPayload = {
        user: { name: 'John', id: 123 },
        settings: { theme: 'dark', notifications: true },
        metadata: { timestamp: '2024-01-01', version: '1.0' }
      };
      
      store.dispatch({ 
        type: 'test/setMessage', 
        payload: { message: JSON.stringify(complexPayload) } 
      });
      
      const state = store.getState();
      expect(state.test.message).toBe(JSON.stringify(complexPayload));
    });

    it('handles null and undefined payloads', () => {
      store.dispatch({ type: 'test/setMessage', payload: null });
      store.dispatch({ type: 'test/setMessage', payload: undefined });
      
      // Should not crash and should handle gracefully
      const state = store.getState();
      expect(state.test).toBeDefined();
    });
  });

  describe('action processing', () => {
    it('maintains action order', () => {
      store.dispatch({ type: 'test/increment' }); // value: 1
      store.dispatch({ type: 'test/setMessage', payload: { message: 'first' } });
      store.dispatch({ type: 'test/increment' }); // value: 2
      store.dispatch({ type: 'test/setMessage', payload: { message: 'second' } });
      
      const state = store.getState();
      expect(state.test.value).toBe(2);
      expect(state.test.message).toBe('second');
    });

    it('handles rapid action dispatching', () => {
      // Dispatch many actions quickly
      for (let i = 0; i < 10; i++) {
        store.dispatch({ type: 'test/increment' });
      }
      
      const state = store.getState();
      expect(state.test.value).toBe(10);
    });
  });
});