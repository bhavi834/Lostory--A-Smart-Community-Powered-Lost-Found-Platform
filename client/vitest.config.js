import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
    globals: true,
    css: false,
    // jsdom page tests take 1-3 s each; on a busy machine they exceeded the 5 s default and
    // failed with timeouts (all 28 pass serially with more time). Assertions are unchanged.
    testTimeout: 15_000,
  },
});
