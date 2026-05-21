import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Load .env before any test or setup runs so UPSTASH_REDIS_URL, DATABASE_URL, etc. are set
// when lib/redis and other modules are first loaded (they read process.env at import time).
// Try config dir (apps/askable) then cwd so it works from monorepo root or apps/askable.
[path.resolve(__dirname), process.cwd()].forEach((root) => {
  const base = { quiet: true as const };
  loadEnv({ ...base, path: path.join(root, '.env') });
  loadEnv({ ...base, path: path.join(root, '.env.local'), override: true });
  loadEnv({ ...base, path: path.join(root, '.env.test'), override: true });
});
process.env.PRISMA_REDIS_CACHE = `false`;

export default defineConfig({
  test: {
    name: 'integration',
    include: ['src/__tests__/integration/**/*.integration.test.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 60_000,
    // afterEach/afterAll run cleanupTestData() (several deleteMany); remote DB often >10s default hook limit
    hookTimeout: 180000,
    setupFiles: [
      path.resolve(__dirname, './src/test-utils/setup-integration-env.ts'),
      path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts'),
    ],
    // Exclude unit tests from integration test runs
    exclude: ['**/node_modules/**', '**/dist/**', '**/__tests__/unit/**'],
    // Run test files sequentially so afterEach cleanup in one file doesn't delete another file's data
    fileParallelism: false,
  },
  resolve: {
    alias: {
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
