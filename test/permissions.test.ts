import { describe, it, expect, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import permissionSlice, { 
  setGlobalDecision, 
  setConversationDecision, 
  selectDecision,
  clearAllPermissions
} from '../src/store/permissionSlice';

// Create a minimal store for testing
const createTestStore = () => {
  return configureStore({
    reducer: {
      permissions: permissionSlice,
    },
  });
};

describe('Permissions System Tests', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
  });

  it('should store and retrieve global permission decisions', () => {
    // Set a global permission
    store.dispatch(setGlobalDecision({ tool: 'test-tool', decision: 'allow' }));
    
    const state = store.getState();
    expect(selectDecision(state, undefined, 'test-tool')).toBe('allow');
    expect(selectDecision(state, 'conversation-1', 'test-tool')).toBe('allow'); // should fall back to global
  });

  it('should store and retrieve conversation-specific permission decisions', () => {
    // Set conversation-specific permission
    store.dispatch(setConversationDecision({ 
      conversationId: 'conversation-1', 
      tool: 'test-tool', 
      decision: 'deny' 
    }));
    
    const state = store.getState();
    expect(selectDecision(state, 'conversation-1', 'test-tool')).toBe('deny');
    expect(selectDecision(state, 'conversation-2', 'test-tool')).toBeNull(); // different conversation
    expect(selectDecision(state, undefined, 'test-tool')).toBeNull(); // no global set
  });

  it('should prioritize conversation-specific over global permissions', () => {
    // Set global permission
    store.dispatch(setGlobalDecision({ tool: 'test-tool', decision: 'allow' }));
    
    // Override with conversation-specific permission
    store.dispatch(setConversationDecision({ 
      conversationId: 'conversation-1', 
      tool: 'test-tool', 
      decision: 'deny' 
    }));
    
    const state = store.getState();
    expect(selectDecision(state, 'conversation-1', 'test-tool')).toBe('deny'); // conversation-specific
    expect(selectDecision(state, 'conversation-2', 'test-tool')).toBe('allow'); // falls back to global
  });

  it('should handle multiple tools and conversations', () => {
    // Set permissions for different tools and conversations
    store.dispatch(setGlobalDecision({ tool: 'tool-1', decision: 'allow' }));
    store.dispatch(setGlobalDecision({ tool: 'tool-2', decision: 'deny' }));
    
    store.dispatch(setConversationDecision({ 
      conversationId: 'conv-1', 
      tool: 'tool-1', 
      decision: 'deny' 
    }));
    
    store.dispatch(setConversationDecision({ 
      conversationId: 'conv-2', 
      tool: 'tool-3', 
      decision: 'allow' 
    }));
    
    const state = store.getState();
    
    // Check various combinations
    expect(selectDecision(state, 'conv-1', 'tool-1')).toBe('deny'); // conversation override
    expect(selectDecision(state, 'conv-1', 'tool-2')).toBe('deny'); // falls back to global
    expect(selectDecision(state, 'conv-2', 'tool-1')).toBe('allow'); // falls back to global
    expect(selectDecision(state, 'conv-2', 'tool-3')).toBe('allow'); // conversation-specific
    expect(selectDecision(state, 'conv-3', 'tool-3')).toBeNull(); // no permission set
  });

  it('should clear all permissions', () => {
    // Set some permissions
    store.dispatch(setGlobalDecision({ tool: 'tool-1', decision: 'allow' }));
    store.dispatch(setConversationDecision({ 
      conversationId: 'conv-1', 
      tool: 'tool-2', 
      decision: 'deny' 
    }));
    
    // Clear all
    store.dispatch(clearAllPermissions());
    
    const state = store.getState();
    expect(selectDecision(state, undefined, 'tool-1')).toBeNull();
    expect(selectDecision(state, 'conv-1', 'tool-2')).toBeNull();
  });
});
