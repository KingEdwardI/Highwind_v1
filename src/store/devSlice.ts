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

const createDefaultProfile = (): DevProfile => ({
  enabledTools: {},                                  // empty = all enabled by default
  permissions: {},                                   // empty = use defaults.permission
  defaults: {
    permission: "allow" as Permission,
    timeoutMs: 10_000,
    maxOutputKB: 1024,                              // 1MB
    maxParallel: 3,
    dryRun: false,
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
        defaults: { ...current.defaults, ...(patch.defaults || {}) },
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
  updateDefaults,
  updateAllowlist,
} = devSlice.actions;

export default devSlice.reducer;
