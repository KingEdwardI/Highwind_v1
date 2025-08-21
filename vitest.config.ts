import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./test/setupTests.ts'],
  },
  resolve: {
    alias: {
      '@': '/src',
      '@highwind/tools': '/packages/tools/dist',
      '@highwind/mcp-server': '/packages/mcp-server/dist',
    },
  },
});
