import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import * as R from 'ramda';

// Separate settings by category for clean organization
export interface AppSettings {
  // UI Preferences
  appearance: {
    autoScroll: boolean;
    showTimestamps: boolean;
    theme: 'dark' | 'light' | 'auto';
    sidebarExpanded?: boolean; // persisted UI state
  };
  
  // API Credentials
  credentials: {
    openaiApiKey: string;
  };
  
  // Chat Behavior  
  chat: {
    maxTokens: number;
    temperature: number;
    systemMessage: {
      enabled: boolean;
      defaultPrompt: string;
    };
  };
}

export interface SettingsState {
  settings: AppSettings;
  isModalOpen: boolean;
  lastSaved: string | null;
}

const defaultSettings: AppSettings = {
  appearance: {
    autoScroll: true,
    showTimestamps: false,
    theme: 'dark',
    sidebarExpanded: false,
  },
  credentials: {
    openaiApiKey: '',
  },
  chat: {
    maxTokens: 2048,
    temperature: 0.7,
    systemMessage: {
      enabled: false,
      defaultPrompt: "You are a helpful AI assistant.",
    },
  },
};

// Load settings from localStorage with fallback
const loadPersistedSettings = (): AppSettings => {
  try {
    const stored = localStorage.getItem('highwind-settings');
    if (!stored) return defaultSettings;
    
    const parsed = JSON.parse(stored);
    // Merge with defaults to handle version updates gracefully
    return R.mergeDeepRight(defaultSettings, parsed) as AppSettings;
  } catch (error) {
    console.warn('Failed to load settings from localStorage:', error);
    return defaultSettings;
  }
};

// Persist settings to localStorage
const persistSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem('highwind-settings', JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings to localStorage:', error);
  }
};

const initialState: SettingsState = {
  settings: loadPersistedSettings(),
  isModalOpen: false,
  lastSaved: null,
};

export const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateSettings: (state, action: PayloadAction<Partial<AppSettings>>) => {
      // Deep merge the settings
      state.settings = R.mergeDeepRight(state.settings, action.payload) as AppSettings;
      state.lastSaved = new Date().toISOString();
      
      // Persist to localStorage
      persistSettings(state.settings);
    },
    
    updateCredentials: (state, action: PayloadAction<Partial<AppSettings['credentials']>>) => {
      state.settings.credentials = R.mergeDeepRight(state.settings.credentials, action.payload) as AppSettings['credentials'];
      state.lastSaved = new Date().toISOString();
      persistSettings(state.settings);
    },
    
    updateAppearance: (state, action: PayloadAction<Partial<AppSettings['appearance']>>) => {
      state.settings.appearance = R.mergeDeepRight(state.settings.appearance, action.payload) as AppSettings['appearance'];
      state.lastSaved = new Date().toISOString();
      persistSettings(state.settings);
    },
    
    updateChatSettings: (state, action: PayloadAction<Partial<AppSettings['chat']>>) => {
      state.settings.chat = R.mergeDeepRight(state.settings.chat, action.payload) as AppSettings['chat'];
      state.lastSaved = new Date().toISOString();
      persistSettings(state.settings);
    },
    
    resetSettings: (state) => {
      state.settings = defaultSettings;
      state.lastSaved = new Date().toISOString();
      persistSettings(state.settings);
    },
    
    openSettingsModal: (state) => {
      state.isModalOpen = true;
    },
    
    closeSettingsModal: (state) => {
      state.isModalOpen = false;
    },
  },
});

export const {
  updateSettings,
  updateCredentials,
  updateAppearance,
  updateChatSettings,
  resetSettings,
  openSettingsModal,
  closeSettingsModal,
} = settingsSlice.actions;

export default settingsSlice.reducer;
