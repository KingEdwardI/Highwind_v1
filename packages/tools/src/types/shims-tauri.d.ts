// Ambient module shims so TypeScript doesn't error when building without Tauri plugins
declare module '@tauri-apps/plugin-fs' {
  // Use unknown to avoid any leakage; the runtime code type-guards
  const anyModule: unknown;
  export = anyModule;
}

declare module '@tauri-apps/api/fs' {
  const anyModule: unknown;
  export = anyModule;
}

