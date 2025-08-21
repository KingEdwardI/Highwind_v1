import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StorageService, STORAGE_KEYS } from '../services/storage';

type Decision = 'allow' | 'deny';
type ToolName = string;
type ConversationId = string;

interface PermissionState {
  global: Record<ToolName, Decision>;
  conversations: Record<ConversationId, Record<ToolName, Decision>>;
}

// Load persisted global permissions (only global, not conversation-specific)
const loadPersistedGlobalPermissions = (): Record<ToolName, Decision> => {
  try {
    const stored = StorageService.readJSON(STORAGE_KEYS.permissions, { global: {} });
    return stored.global || {};
  } catch {
    return {};
  }
};

const initialState: PermissionState = { 
  global: loadPersistedGlobalPermissions(), 
  conversations: {} 
};

const permissionSlice = createSlice({
  name: 'permissions',
  initialState,
  reducers: {
    setGlobalDecision(state, { payload }: PayloadAction<{ tool: ToolName; decision: Decision }>) {
      state.global[payload.tool] = payload.decision;
    },
    setConversationDecision(
      state,
      { payload }: PayloadAction<{ conversationId: ConversationId; tool: ToolName; decision: Decision }>
    ) {
      if (!state.conversations[payload.conversationId]) {
        state.conversations[payload.conversationId] = {};
      }
      state.conversations[payload.conversationId][payload.tool] = payload.decision;
    },
    clearConversationPermissions(state, { payload }: PayloadAction<{ conversationId: ConversationId }>) {
      delete state.conversations[payload.conversationId];
    },
    clearAllPermissions(state) {
      state.global = {};
      state.conversations = {};
    }
  }
});

export const { 
  setGlobalDecision, 
  setConversationDecision, 
  clearConversationPermissions, 
  clearAllPermissions 
} = permissionSlice.actions;

export default permissionSlice.reducer;

// Selectors
export const selectGlobalDecision = (state: { permissions: PermissionState }, tool: ToolName) => 
  state.permissions.global[tool];

export const selectConversationDecision = (
  state: { permissions: PermissionState }, 
  conversationId: ConversationId, 
  tool: ToolName
) => state.permissions.conversations[conversationId]?.[tool];

export const selectDecision = (
  state: { permissions: PermissionState },
  conversationId: ConversationId | undefined,
  tool: ToolName
) => {
  const conv = conversationId ? selectConversationDecision(state, conversationId, tool) : undefined;
  return conv ?? selectGlobalDecision(state, tool) ?? null;
};

// Persist global permissions to localStorage (only global, not conversation-specific)
export const persistGlobalPermissions = (state: PermissionState) => {
  try {
    StorageService.writeJSON(STORAGE_KEYS.permissions, { global: state.global });
  } catch (error) {
    console.warn('Failed to persist global permissions:', error);
  }
};
