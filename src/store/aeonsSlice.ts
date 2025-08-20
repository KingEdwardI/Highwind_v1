import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { createDefaultProfile, type DevProfile } from './devSlice';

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
      state.aeons = action.payload || {};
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
  },
});

export const { createAeon, updateAeon, deleteAeon, selectAeon, loadAeons, resetAeonToDefaults, startChatFromAeon } = aeonsSlice.actions;

export type { DevProfile };


