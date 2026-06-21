import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Load .env files before any tests so modules that read process.env at import time
// (like lib/redis and lib/websocket/voice-proxy.js) see UPSTASH_REDIS_URL, etc.
[path.resolve(__dirname), process.cwd()].forEach((root) => {
  const base = { quiet: true as const };
  loadEnv({ ...base, path: path.join(root, '.env') });
  loadEnv({ ...base, path: path.join(root, '.env.local'), override: true });
  loadEnv({ ...base, path: path.join(root, '.env.test'), override: true });
});

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
    globals: true,
    setupFiles: [path.resolve(__dirname, './src/test-utils/setup-tests.ts')],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
      },
    },
  },
  resolve: {
    alias: {
      // @repo/ui imports `next/navigation`; without this, Vite resolves packages/ui's nested next and bypasses vi.mock.
      'next/navigation': path.resolve(__dirname, './src/test-utils/next-navigation-stub.ts'),
      '@': path.resolve(__dirname, './src'),
      '@repo/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@repo/lib': path.resolve(__dirname, '../../packages/lib/src'),
      '@repo/themes': path.resolve(__dirname, '../../packages/themes/src'),
      '@cms': path.resolve(__dirname, '../../cms'),
      '@askable-cms': path.resolve(__dirname, './cms'),
    },
  },
});

