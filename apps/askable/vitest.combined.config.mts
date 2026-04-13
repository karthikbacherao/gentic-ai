import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Load .env before any test or setup runs so UPSTASH_REDIS_URL, DATABASE_URL, etc.
// are set when modules like lib/redis or websocket/voice-proxy read process.env at import time.
// Mirror the pattern from vitest.integration.config.mts.
[path.resolve(__dirname), process.cwd()].forEach((root) => {
  const base = { quiet: true as const };
  loadEnv({ ...base, path: path.join(root, '.env') });
  loadEnv({ ...base, path: path.join(root, '.env.local'), override: true });
  loadEnv({ ...base, path: path.join(root, '.env.test'), override: true });
});

/**
 * Vitest configuration for combined integration + regression tests
 * Used for cumulative coverage calculation
 */
export default defineConfig({
  plugins: [react()],
  test: {
    name: 'combined-integration-regression',
    include: [
      'src/__tests__/unit/**/*.test.ts',
      'src/__tests__/unit/**/*.test.tsx',
      'src/__tests__/integration/**/*.integration.test.ts',
      'src/__tests__/regression/**/*.regression.test.ts',
      'src/__tests__/regression/**/*.{test,spec}.ts',
    ],
    // Default happy-dom matches vitest.config.mts so all React / DOM unit tests (demo, dashboard, web, widget) work.
    // Integration + regression stay on node (API/DB; no DOM).
    environment: 'happy-dom',
    // @ts-expect-error Vitest supports environmentMatchGlobs; InlineConfig types omit it in this toolchain
    environmentMatchGlobs: [
      ['src/__tests__/integration/**', 'node'],
      ['src/__tests__/regression/**', 'node'],
    ],
    globals: true,
    testTimeout: 30000, // Longer timeout for integration/regression tests
    // afterEach/afterAll run cleanupTestData(); remote DB often exceeds Vitest’s default 10s hook limit
    hookTimeout: 180000,
    setupFiles: [
      path.resolve(__dirname, './src/test-utils/setup-integration-env.ts'),
      path.resolve(__dirname, './src/test-utils/setup-tests.ts'),
      path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts'),
    ],
    exclude: ['**/node_modules/**', '**/dist/**'],
    // Run test files sequentially to avoid cross-file cleanup deleting data
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // Release metric target in rlse-doc is 65–70% lines; thresholds set to 60 so a representative
      // combined run still emits HTML/JSON when slightly below stretch (see coverage-report.md).
      thresholds: {
        lines: 60,
        functions: 55,
        branches: 45,
        statements: 60,
      },
    },
  },
  resolve: {
    alias: {
      'next/navigation': path.resolve(__dirname, './src/test-utils/next-navigation-stub.ts'),
      '@': path.resolve(__dirname, './src'),
      '@repo/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@repo/lib': path.resolve(__dirname, '../../packages/lib/src'),
      '@repo/themes': path.resolve(__dirname, '../../packages/themes/src'),
      '@cms': path.resolve(__dirname, '../../cms'),
    },
  },
});
