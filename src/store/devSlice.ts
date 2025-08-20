import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type Permission = "allow" | "ask" | "deny";

export interface DevProfile {
  enabledTools: Record<string, boolean>;              // "math.add": true
  permissions: Record<string, Permission>;           // overrides only
  defaults: {                                        // runner guards
    permission: Permission;                          // default if no override
    timeoutMs: number;
    maxOutputKB: number;
    maxParallel: number;
    dryRun: boolean;
    exposeOpenAITools: boolean;                      // include function specs in provider requests
    useOllamaXmlPrompt: boolean;                     // inject XML tool-call system prompt
  };
  modelParams: {                                     // model parameters
    temperature: number;
    maxTokens: number;
    topP: number;
    topK: number;
  };
  allowlist: { domains: string[] };                  // net.fetch gate
  recentRuns: Array<{                                // ring buffer (max 10)
    ts: number;
    name: string;
    ok: boolean;
    ms: number;
  }>;
}

export interface DevState {
  // Per-conversation dev profiles
  profiles: Record<string, DevProfile>;              // conversationId -> profile
  // Global defaults for new conversations
  globalDefaults: DevProfile;
  // Ask permission state (per conversation)
  askedPermissions: Record<string, Record<string, boolean>>; // conversationId -> toolName -> asked
}

export const createDefaultProfile = (): DevProfile => ({
  enabledTools: {},                                  // empty = all enabled by default
  permissions: {},                                   // empty = use defaults.permission
  defaults: {
    permission: "allow" as Permission,
    timeoutMs: 10_000,
    maxOutputKB: 1024,                              // 1MB
    maxParallel: 3,
    dryRun: false,
    exposeOpenAITools: true,
    useOllamaXmlPrompt: true,
  },
  modelParams: {
    temperature: 0.7,
    maxTokens: 2048,
    topP: 0.9,
    topK: 40,
  },
  allowlist: { domains: [] },                        // empty = block all external requests
  recentRuns: [],
});

const initialState: DevState = {
  profiles: {},
  globalDefaults: createDefaultProfile(),
  askedPermissions: {},
};

export const devSlice = createSlice({
  name: 'dev',
  initialState,
  reducers: {
    setProfile: (state, action: PayloadAction<{ conversationId: string; profile: DevProfile }>) => {
      const { conversationId, profile } = action.payload;
      state.profiles[conversationId] = profile;
    },
    
    patchProfile: (state, action: PayloadAction<{ conversationId: string; patch: Partial<DevProfile> }>) => {
      const { conversationId, patch } = action.payload;
      const current = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...current,
        ...patch,
        // Deep merge for nested objects
        enabledTools: { ...current.enabledTools, ...(patch.enabledTools || {}) },
        permissions: { ...current.permissions, ...(patch.permissions || {}) },
        defaults: { ...current.defaults, ...(patch.defaults || {}) },
        modelParams: { ...current.modelParams, ...(patch.modelParams || {}) },
        allowlist: { ...current.allowlist, ...(patch.allowlist || {}) },
      };
    },
    
    logRun: (state, action: PayloadAction<{ 
      conversationId: string; 
      run: { name: string; ok: boolean; ms: number; ts: number } 
    }>) => {
      const { conversationId, run } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      
      // Add to recent runs, maintain max 10 entries (ring buffer)
      const recentRuns = [...profile.recentRuns, run].slice(-10);
      
      state.profiles[conversationId] = {
        ...profile,
        recentRuns,
      };
    },
    
    applyAsDefault: (state, action: PayloadAction<DevProfile>) => {
      state.globalDefaults = action.payload;
    },
    
    setToolEnabled: (state, action: PayloadAction<{ 
      conversationId: string; 
      toolName: string; 
      enabled: boolean 
    }>) => {
      const { conversationId, toolName, enabled } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        enabledTools: { ...profile.enabledTools, [toolName]: enabled },
      };
    },
    
    setToolPermission: (state, action: PayloadAction<{ 
      conversationId: string; 
      toolName: string; 
      permission: Permission 
    }>) => {
      const { conversationId, toolName, permission } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        permissions: { ...profile.permissions, [toolName]: permission },
      };
    },
    
    markPermissionAsked: (state, action: PayloadAction<{ 
      conversationId: string; 
      toolName: string 
    }>) => {
      const { conversationId, toolName } = action.payload;
      if (!state.askedPermissions[conversationId]) {
        state.askedPermissions[conversationId] = {};
      }
      state.askedPermissions[conversationId][toolName] = true;
    },
    
    resetProfile: (state, action: PayloadAction<string>) => {
      const conversationId = action.payload;
      state.profiles[conversationId] = createDefaultProfile();
      delete state.askedPermissions[conversationId];
    },
    
    resetDefaults: (state, action: PayloadAction<string>) => {
      const conversationId = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        defaults: { ...state.globalDefaults.defaults },
      };
    },
    
    resetModelParams: (state, action: PayloadAction<string>) => {
      const conversationId = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        modelParams: { ...state.globalDefaults.modelParams },
      };
    },
    
    updateDefaults: (state, action: PayloadAction<{ 
      conversationId: string; 
      defaults: Partial<DevProfile['defaults']> 
    }>) => {
      const { conversationId, defaults } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        defaults: { ...profile.defaults, ...defaults },
      };
    },
    
    updateModelParams: (state, action: PayloadAction<{ 
      conversationId: string; 
      modelParams: Partial<DevProfile['modelParams']> 
    }>) => {
      const { conversationId, modelParams } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        modelParams: { ...profile.modelParams, ...modelParams },
      };
    },
    
    updateAllowlist: (state, action: PayloadAction<{ 
      conversationId: string; 
      domains: string[] 
    }>) => {
      const { conversationId, domains } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        allowlist: { domains },
      };
    },
  },
});

export const {
  setProfile,
  patchProfile,
  logRun,
  applyAsDefault,
  setToolEnabled,
  setToolPermission,
  markPermissionAsked,
  resetProfile,
  resetDefaults,
  updateDefaults,
  resetModelParams,
  updateModelParams,
  updateAllowlist,
} = devSlice.actions;

export default devSlice.reducer;
