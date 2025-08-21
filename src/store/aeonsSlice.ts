import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { createDefaultProfile, type DevProfile, computeSmartDefaults } from './devSlice';

export type AeonVersionSnapshot = {
  name: string;
  icon?: string;
  description?: string;
  model: string;
  systemPrompt: string;
  profile: DevProfile;
};

export type AeonVersion = {
  id: string;
  name: string;          // User-provided version name
  description: string;   // User-provided version description  
  createdAt: string;
  snapshot: AeonVersionSnapshot;  // Complete aeon state at time of version
};

export type AeonSuggestedModel = {
  id: string;
  modelName: string;
  reason?: string;
  createdAt: string;
};

export type Aeon = {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  model: string;
  systemPrompt: string;
  profile: DevProfile;
  versions: AeonVersion[];
  suggestedModels: AeonSuggestedModel[];
};

export type AeonsState = {
  aeons: Record<string, Aeon>;
  selectedAeonId: string | null;
};

const initialState: AeonsState = {
  aeons: {},
  selectedAeonId: null,
};

export const aeonsSlice = createSlice({
  name: 'aeons',
  initialState,
  reducers: {
    createAeon: (state, action: PayloadAction<{ name?: string; model?: string } | undefined>) => {
      const now = new Date().toISOString();
      const id = Date.now().toString();
      const name = action.payload?.name || `New Aeon ${new Date().toISOString()}`;
      const model = action.payload?.model || 'llama2';
      state.aeons[id] = {
        id,
        name,
        icon: '',
        description: '',
        createdAt: now,
        updatedAt: now,
        model,
        systemPrompt: '',
        profile: createDefaultProfile(),
        versions: [],
        suggestedModels: [],
      };
      state.selectedAeonId = id;
    },
    updateAeon: (state, action: PayloadAction<{ id: string; changes: Partial<Pick<Aeon, 'name' | 'icon' | 'description' | 'systemPrompt' | 'model' | 'profile'>> }>) => {
      const { id, changes } = action.payload;
      const current = state.aeons[id];
      if (!current) return;
      state.aeons[id] = {
        ...current,
        ...changes,
        profile: changes.profile ? { ...current.profile, ...changes.profile } : current.profile,
        updatedAt: new Date().toISOString(),
      };
    },
    deleteAeon: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      delete state.aeons[id];
      if (state.selectedAeonId === id) state.selectedAeonId = null;
    },
    selectAeon: (state, action: PayloadAction<string | null>) => {
      state.selectedAeonId = action.payload;
    },
    loadAeons: (state, action: PayloadAction<Record<string, Aeon>>) => {
      const loadedAeons = action.payload || {};
      // Migrate existing Aeons to include new properties
      Object.keys(loadedAeons).forEach(id => {
        const aeon = loadedAeons[id];
        if (!aeon.versions) aeon.versions = [];
        if (!aeon.suggestedModels) aeon.suggestedModels = [];
        
        // Migrate old version format to new snapshot format
        aeon.versions = aeon.versions.map((version: any) => {
          if (!version.snapshot) {
            // Old version format - convert to new format with current aeon state as snapshot
            return {
              ...version,
              snapshot: {
                name: aeon.name,
                icon: aeon.icon,
                description: aeon.description,
                model: aeon.model,
                systemPrompt: aeon.systemPrompt,
                profile: JSON.parse(JSON.stringify(aeon.profile || createDefaultProfile())),
              }
            };
          }
          return version;
        });
      });
      state.aeons = loadedAeons;
    },
    resetAeonToDefaults: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      const current = state.aeons[id];
      if (!current) return;
      state.aeons[id] = {
        ...current,
        systemPrompt: '',
        profile: createDefaultProfile(),
        updatedAt: new Date().toISOString(),
      };
    },
    startChatFromAeon: (_state, _action: PayloadAction<{ aeonId: string }>) => {
      // No-op reducer; handled by listener middleware
    },
    addVersion: (state, action: PayloadAction<{ aeonId: string; name: string; description: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      
      // Create a complete snapshot of the aeon's current state
      const snapshot: AeonVersionSnapshot = {
        name: aeon.name,
        icon: aeon.icon,
        description: aeon.description,
        model: aeon.model,
        systemPrompt: aeon.systemPrompt,
        profile: JSON.parse(JSON.stringify(aeon.profile)), // Deep copy profile
      };
      
      const version: AeonVersion = {
        id: Date.now().toString(),
        name: action.payload.name,
        description: action.payload.description,
        createdAt: new Date().toISOString(),
        snapshot,
      };
      aeon.versions.push(version);
      aeon.updatedAt = new Date().toISOString();
    },
    deleteVersion: (state, action: PayloadAction<{ aeonId: string; versionId: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      aeon.versions = aeon.versions.filter(v => v.id !== action.payload.versionId);
      aeon.updatedAt = new Date().toISOString();
    },
    restoreVersion: (state, action: PayloadAction<{ aeonId: string; versionId: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      
      const version = aeon.versions.find(v => v.id === action.payload.versionId);
      if (!version) return;
      
      // Restore all properties from the snapshot while preserving metadata
      const { snapshot } = version;
      state.aeons[action.payload.aeonId] = {
        ...aeon,
        name: snapshot.name,
        icon: snapshot.icon,
        description: snapshot.description,
        model: snapshot.model,
        systemPrompt: snapshot.systemPrompt,
        profile: JSON.parse(JSON.stringify(snapshot.profile)), // Deep copy profile
        updatedAt: new Date().toISOString(),
      };
    },
    addSuggestedModel: (state, action: PayloadAction<{ aeonId: string; modelName: string; reason?: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      const suggestedModel: AeonSuggestedModel = {
        id: Date.now().toString(),
        modelName: action.payload.modelName,
        reason: action.payload.reason,
        createdAt: new Date().toISOString(),
      };
      aeon.suggestedModels.push(suggestedModel);
      aeon.updatedAt = new Date().toISOString();
    },
    deleteSuggestedModel: (state, action: PayloadAction<{ aeonId: string; modelId: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      aeon.suggestedModels = aeon.suggestedModels.filter(m => m.id !== action.payload.modelId);
      aeon.updatedAt = new Date().toISOString();
    },
    applySmartDefaultsToAeon: (state, action: PayloadAction<{ aeonId: string }>) => {
      const aeon = state.aeons[action.payload.aeonId];
      if (!aeon) return;
      
      const { temperature, maxTokens, topP } = aeon.profile.modelParams;

      // Compute smart defaults based on current core parameters (with sane fallbacks)
      const smartDefaults = computeSmartDefaults(
        Number.isFinite(temperature) ? temperature : 0.7,
        Number.isFinite(maxTokens) ? maxTokens : 2048,
        Number.isFinite(topP) ? topP : 0.9,
      );
      
      aeon.profile = {
        ...aeon.profile,
        modelParams: { ...aeon.profile.modelParams, ...smartDefaults },
      };
      aeon.updatedAt = new Date().toISOString();
    },
  },
});

export const { 
  createAeon, 
  updateAeon, 
  deleteAeon, 
  selectAeon, 
  loadAeons, 
  resetAeonToDefaults, 
  startChatFromAeon,
  addVersion,
  deleteVersion,
  restoreVersion,
  addSuggestedModel,
  deleteSuggestedModel,
  applySmartDefaultsToAeon,
} = aeonsSlice.actions;

export type { DevProfile };


