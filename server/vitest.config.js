import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/support/globalSetup.js',
    setupFiles: ['./tests/support/setup.js'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-only-secret-that-is-at-least-32-characters',
      // Cheaper hashing keeps the suite fast; production enforces at least 10 rounds.
      BCRYPT_ROUNDS: '4',
    },
    testTimeout: 20_000,
    hookTimeout: 120_000,
  },
});
