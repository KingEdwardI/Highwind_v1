// Centralized storage service for browser localStorage
// Future: add dbStorage and others behind same interface

export type StorageDriver = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

const safeLocalStorage: StorageDriver = {
  getItem: (key) => {
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  setItem: (key, value) => {
    try { window.localStorage.setItem(key, value); } catch {}
  },
  removeItem: (key) => {
    try { window.localStorage.removeItem(key); } catch {}
  }
};

export const StorageService = {
  driver: safeLocalStorage as StorageDriver,

  readJSON<T>(key: string, fallback: T): T {
    const raw = this.driver.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  writeJSON<T>(key: string, value: T): void {
    try {
      this.driver.setItem(key, JSON.stringify(value));
    } catch {}
  },

  remove(key: string): void {
    this.driver.removeItem(key);
  }
};

export const STORAGE_KEYS = {
  settings: 'highwind-settings',
  conversations: 'highwind-conversations',
  permissions: 'highwind-permissions'
} as const;


