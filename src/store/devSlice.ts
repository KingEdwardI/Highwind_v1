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
    maxTokens: number;                             // maps to num_predict for Ollama
    topP: number;
    topK: number;
    // OpenAI-specific parameters
    frequencyPenalty: number;                      // OpenAI frequency penalty (-2.0 to 2.0)
    presencePenalty: number;                       // OpenAI presence penalty (-2.0 to 2.0)
    // Ollama-specific parameters
    numCtx: number;                                // context window size (default: 2048)
    repeatLastN: number;                           // how far back to look for repetition (default: 64)
    repeatPenalty: number;                         // penalty for repetitions (default: 1.1)
    seed: number;                                  // random seed for reproducibility (default: 0)
    mirostat: number;                              // sampling method: 0=disabled, 1=Mirostat, 2=Mirostat 2.0
    mirostatEta: number;                           // Mirostat learning rate (default: 0.1)
    mirostatTau: number;                           // Mirostat coherence/diversity balance (default: 5.0)
    tfsZ: number;                                  // tail-free sampling (default: 1.0)
    minP: number;                                  // minimum probability threshold (default: 0.0)
  };
  allowlist: { domains: string[] };                  // net.fetch gate
  recentRuns: Array<{                                // ring buffer (max 10)
    ts: number;
    name: string;
    ok: boolean;
    ms: number;
  }>;
  customSystemPrompt?: string;                      // per-conversation custom system prompt override
  toolsHash?: string;                               // cached hash of tools + dev settings for prompt invalidation
}

export interface DevState {
  // Per-conversation dev profiles
  profiles: Record<string, DevProfile>;              // conversationId -> profile
  // Global defaults for new conversations
  globalDefaults: DevProfile;
  // Ask permission state (per conversation)
  askedPermissions: Record<string, Record<string, boolean>>; // conversationId -> toolName -> asked
}

/**
 * Smart algorithms for computing optimal model parameter defaults
 * These functions create intelligent relationships between parameters
 */

// Context length algorithm: f(maxTokens) with diminishing returns
const computeOptimalContextLength = (maxTokens: number): number => {
  // Algorithm: Scale context based on maxTokens with smart buffers
  // Small outputs need proportionally more context for prompt/history
  // Large outputs are more self-contained
  if (maxTokens <= 1000) {
    // Small: generous context for rich prompts and conversation history
    return Math.min(32768, maxTokens * 3 + 512);
  } else if (maxTokens <= 4000) {
    // Medium: balanced scaling
    return Math.min(32768, maxTokens * 2 + 1024);
  } else {
    // Large: efficient scaling for long outputs
    return Math.min(32768, maxTokens * 1.5 + 2048);
  }
};

// Repetition lookback algorithm: f(contextLength) with sensible bounds
const computeOptimalRepeatLastN = (contextLength: number): number => {
  // Algorithm: Proportional to context but with practical limits
  // Too small = ineffective repetition detection
  // Too large = performance impact
  return Math.min(512, Math.max(64, Math.floor(contextLength * 0.08)));
};

// Mirostat Tau algorithm: f(temperature) for coherence/diversity balance
const computeOptimalMirostatTau = (temperature: number): number => {
  // Algorithm: Higher temperature = more diverse output = higher tau
  // Linear scaling with practical bounds for Mirostat effectiveness
  return Math.max(1.0, Math.min(10.0, 2.0 + temperature * 4.0));
};

// TFS Z algorithm: f(temperature, topP) for tail-free sampling
const computeOptimalTfsZ = (temperature: number, topP: number): number => {
  // Algorithm: Complement other sampling methods intelligently
  // High nucleus sampling (low topP) = disable TFS (1.0)
  // High temperature + weak nucleus = enable TFS for tail control
  if (topP < 0.7) {
    return 1.0; // Disable TFS when nucleus sampling is strong
  }
  // Scale TFS inversely with temperature for tail control
  return Math.max(0.5, Math.min(2.0, 1.2 - temperature * 0.3));
};

// Repeat penalty algorithm: f(temperature) for balanced repetition control
const computeOptimalRepeatPenalty = (temperature: number): number => {
  // Algorithm: Higher temperature = less aggressive repetition penalty
  // Low temp outputs are naturally repetitive, need more penalty
  // High temp outputs are naturally diverse, need less penalty
  return Math.max(0.8, Math.min(1.5, 1.3 - temperature * 0.3));
};

export const createDefaultProfile = (): DevProfile => {
  const baseMaxTokens = 2048;
  const baseTemperature = 0.7;
  const baseTopP = 0.9;
  
  // Compute intelligent defaults using our algorithms
  const contextLength = computeOptimalContextLength(baseMaxTokens);
  const repeatLastN = computeOptimalRepeatLastN(contextLength);
  const mirostatTau = computeOptimalMirostatTau(baseTemperature);
  const tfsZ = computeOptimalTfsZ(baseTemperature, baseTopP);
  const repeatPenalty = computeOptimalRepeatPenalty(baseTemperature);

  return ({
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
    // Core parameters (basis for smart defaults)
    temperature: baseTemperature,
    maxTokens: baseMaxTokens,
    topP: baseTopP,
    topK: 40,                                     // Generally good default
    
    // OpenAI-specific parameters
    frequencyPenalty: 0.0,                        // Neutral default
    presencePenalty: 0.0,                         // Neutral default
    
    // Ollama parameters - computed using smart algorithms! 🧠
    numCtx: contextLength,                        // f(maxTokens) - intelligent scaling
    repeatLastN: repeatLastN,                     // f(numCtx) - proportional lookback
    repeatPenalty: repeatPenalty,                 // f(temperature) - temperature-aware
    seed: 0,                                      // Random by default
    mirostat: 0,                                  // Disabled by default (user can enable)
    mirostatEta: 0.1,                             // Standard learning rate
    mirostatTau: mirostatTau,                     // f(temperature) - adaptive coherence
    tfsZ: tfsZ,                                   // f(temperature, topP) - smart tail control
    minP: 0.0,                                    // Disabled by default
  },
  allowlist: { domains: [] },                        // empty = block all external requests
  recentRuns: [],
  });
};

/**
 * Recompute smart defaults for all dependent parameters when base parameters change
 * Call this when user changes temperature, maxTokens, or topP to update related params
 */
export const computeSmartDefaults = (
  temperature: number, 
  maxTokens: number, 
  topP: number
): Partial<DevProfile['modelParams']> => {
  const safeTemp = Number.isFinite(temperature) ? temperature : 0.7;
  const safeMax = Number.isFinite(maxTokens) ? maxTokens : 2048;
  const safeTopP = Number.isFinite(topP) ? topP : 0.9;

  const contextLength = computeOptimalContextLength(safeMax);
  const repeatLastN = computeOptimalRepeatLastN(contextLength);
  const mirostatTau = computeOptimalMirostatTau(safeTemp);
  const tfsZ = computeOptimalTfsZ(safeTemp, safeTopP);
  const repeatPenalty = computeOptimalRepeatPenalty(safeTemp);

  return {
    numCtx: contextLength,
    repeatLastN,
    repeatPenalty,
    mirostatTau,
    tfsZ,
  };
};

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
    
    updateToolsHash: (state, action: PayloadAction<{ 
      conversationId: string; 
      toolsHash: string 
    }>) => {
      const { conversationId, toolsHash } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        toolsHash,
      };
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
    
    updateSystemPrompt: (state, action: PayloadAction<{
      conversationId: string;
      systemPrompt?: string;
    }>) => {
      const { conversationId, systemPrompt } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      state.profiles[conversationId] = {
        ...profile,
        customSystemPrompt: systemPrompt,
      };
    },
    
    applySmartDefaults: (state, action: PayloadAction<{ conversationId: string }>) => {
      const { conversationId } = action.payload;
      const profile = state.profiles[conversationId] || createDefaultProfile();
      const { temperature, maxTokens, topP } = profile.modelParams;
      
      // Compute smart defaults based on current core parameters
      const smartDefaults = computeSmartDefaults(temperature, maxTokens, topP);
      
      state.profiles[conversationId] = {
        ...profile,
        modelParams: { ...profile.modelParams, ...smartDefaults },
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
  updateToolsHash,
  resetProfile,
  resetDefaults,
  updateDefaults,
  resetModelParams,
  updateModelParams,
  updateAllowlist,
  updateSystemPrompt,
  applySmartDefaults,
} = devSlice.actions;

