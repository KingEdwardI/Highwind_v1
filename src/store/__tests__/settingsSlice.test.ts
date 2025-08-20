import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock localStorage before importing the module
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Import after mocking
import { settingsSlice, updateSettings, updateCredentials, updateAppearance, updateChatSettings, resetSettings } from '../settingsSlice';

describe('settingsSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initial state', () => {
    it('has expected default settings structure', () => {
      // Test the default settings object directly since loadPersistedSettings runs at module load
      const initialState = settingsSlice.getInitialState();
      
      expect(initialState.settings.appearance.theme).toBe('dark');
      expect(initialState.settings.chat.maxTokens).toBe(2048);
      expect(initialState.settings.credentials.openaiApiKey).toBe('');
      expect(initialState.settings.appearance.autoScroll).toBe(true);
      expect(initialState.settings.chat.temperature).toBe(0.7);
    });
  });

  describe('updateSettings', () => {
    it('deep merges partial settings', () => {
      const initialState = {
        settings: {
          appearance: { theme: 'dark', autoScroll: true },
          chat: { maxTokens: 2048, temperature: 0.7 }
        },
        lastSaved: null
      };

      const action = updateSettings({
        appearance: { theme: 'light' },
        chat: { temperature: 0.9 }
      });

      const newState = settingsSlice.reducer(initialState, action);

      expect(newState.settings.appearance.theme).toBe('light');
      expect(newState.settings.appearance.autoScroll).toBe(true); // unchanged
      expect(newState.settings.chat.temperature).toBe(0.9);
      expect(newState.settings.chat.maxTokens).toBe(2048); // unchanged
      expect(newState.lastSaved).toBe('2024-01-01T00:00:00.000Z');
    });

    it('persists settings to localStorage', () => {
      const initialState = {
        settings: { appearance: { theme: 'dark' } },
        lastSaved: null
      };

      const action = updateSettings({ appearance: { theme: 'light' } });
      settingsSlice.reducer(initialState, action);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'highwind-settings',
        expect.stringContaining('"theme":"light"')
      );
    });
  });

  describe('updateCredentials', () => {
    it('updates only credential fields', () => {
      const initialState = {
        settings: {
          credentials: { openaiApiKey: 'old-key' },
          appearance: { theme: 'dark' }
        },
        lastSaved: null
      };

      const action = updateCredentials({ openaiApiKey: 'new-key' });
      const newState = settingsSlice.reducer(initialState, action);

      expect(newState.settings.credentials.openaiApiKey).toBe('new-key');
      expect(newState.settings.appearance.theme).toBe('dark'); // unchanged
      expect(newState.lastSaved).toBe('2024-01-01T00:00:00.000Z');
    });
  });

  describe('updateAppearance', () => {
    it('updates only appearance fields', () => {
      const initialState = {
        settings: {
          appearance: { theme: 'dark', autoScroll: true },
          chat: { maxTokens: 2048 }
        },
        lastSaved: null
      };

      const action = updateAppearance({ theme: 'light', sidebarExpanded: true });
      const newState = settingsSlice.reducer(initialState, action);

      expect(newState.settings.appearance.theme).toBe('light');
      expect(newState.settings.appearance.sidebarExpanded).toBe(true);
      expect(newState.settings.appearance.autoScroll).toBe(true); // unchanged
      expect(newState.settings.chat.maxTokens).toBe(2048); // unchanged
    });
  });

  describe('updateChatSettings', () => {
    it('updates only chat fields', () => {
      const initialState = {
        settings: {
          chat: { maxTokens: 2048, temperature: 0.7 },
          appearance: { theme: 'dark' }
        },
        lastSaved: null
      };

      const action = updateChatSettings({ 
        maxTokens: 4096, 
        systemMessage: { enabled: true, defaultPrompt: 'Custom prompt' }
      });
      const newState = settingsSlice.reducer(initialState, action);

      expect(newState.settings.chat.maxTokens).toBe(4096);
      expect(newState.settings.chat.systemMessage.enabled).toBe(true);
      expect(newState.settings.chat.systemMessage.defaultPrompt).toBe('Custom prompt');
      expect(newState.settings.chat.temperature).toBe(0.7); // unchanged
      expect(newState.settings.appearance.theme).toBe('dark'); // unchanged
    });
  });

  describe('resetSettings', () => {
    it('resets all settings to defaults', () => {
      const initialState = {
        settings: {
          appearance: { theme: 'light', autoScroll: false },
          chat: { maxTokens: 4096, temperature: 0.9 },
          credentials: { openaiApiKey: 'some-key' }
        },
        lastSaved: null
      };

      const action = resetSettings();
      const newState = settingsSlice.reducer(initialState, action);

      expect(newState.settings.appearance.theme).toBe('dark');
      expect(newState.settings.appearance.autoScroll).toBe(true);
      expect(newState.settings.chat.maxTokens).toBe(2048);
      expect(newState.settings.chat.temperature).toBe(0.7);
      expect(newState.settings.credentials.openaiApiKey).toBe('');
      expect(newState.lastSaved).toBe('2024-01-01T00:00:00.000Z');
    });

    it('persists reset settings to localStorage', () => {
      const initialState = {
        settings: { appearance: { theme: 'light' } },
        lastSaved: null
      };

      const action = resetSettings();
      settingsSlice.reducer(initialState, action);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'highwind-settings',
        expect.stringContaining('"theme":"dark"')
      );
    });
  });

  describe('localStorage persistence', () => {
    it('handles localStorage setItem errors gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });

      const initialState = {
        settings: { appearance: { theme: 'dark' } },
        lastSaved: null
      };

      const action = updateSettings({ appearance: { theme: 'light' } });
      
      // Should not throw, just log error
      expect(() => {
        settingsSlice.reducer(initialState, action);
      }).not.toThrow();
    });
  });
});
