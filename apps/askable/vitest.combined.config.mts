import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';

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
  test: {
    name: 'combined-integration-regression',
    include: [
			'src/__tests__/unit/**/*.test.ts',
      'src/__tests__/integration/**/*.integration.test.ts',
      'src/__tests__/regression/**/*.regression.test.ts',
      'src/__tests__/regression/**/*.{test,spec}.ts',
    ],
    environment: 'node',
		environmentMatchGlobs: [
    	['src/__tests__/unit/web/**', 'happy-dom'],
    	['src/__tests__/unit/widget/**', 'happy-dom'],
  	],
    globals: true,
    testTimeout: 30000, // Longer timeout for integration/regression tests
    setupFiles: [path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts')],
    // Exclude unit tests from combined runs
    exclude: ['**/node_modules/**', '**/dist/**'],
    // Run test files sequentially to avoid cross-file cleanup deleting data
    fileParallelism: false,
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
      '@': path.resolve(__dirname, './src'),
      '@repo/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@repo/lib': path.resolve(__dirname, '../../packages/lib/src'),
      '@repo/themes': path.resolve(__dirname, '../../packages/themes/src'),
      '@cms': path.resolve(__dirname, '../../cms'),
    },
  },
});
