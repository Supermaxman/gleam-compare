import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    testTimeout: 60000, // 60 seconds for API tests
    environmentMatchGlobs: [
      // Use node environment for provider API tests (FormData works correctly)
      ['src/test/providers.test.ts', 'node'],
    ],
  },
});
