import path from 'node:path';
import { defineConfig } from 'vitest/config';
import { loadIntegrationEnv } from './src/test-utils/load-integration-env';

process.env.ASKABLE_TEST_SUITE = 'regression';
loadIntegrationEnv();

/**
 * Vitest configuration for regression tests
 * These tests verify API compatibility and critical paths
 */
export default defineConfig({
  test: {
    name: 'regression',
    include: ['src/__tests__/regression/**/*.regression.test.ts', 'src/__tests__/regression/**/*.{test,spec}.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 180000,
    setupFiles: [
      path.resolve(__dirname, './src/test-utils/setup-integration-env.ts'),
      path.resolve(__dirname, './src/test-utils/setup-regression-tests.ts'),
      path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts'),
    ],
    exclude: ['**/node_modules/**', '**/dist/**', '**/__tests__/unit/**', '**/__tests__/integration/**'],
    fileParallelism: false,
    maxWorkers: 1,
    pool: 'threads',
  },
  resolve: {
    alias: [
      {
        find: '@repo/database/client',
        replacement: path.resolve(__dirname, '../../packages/database/generated/client'),
      },
      {
        find: '@repo/database',
        replacement: path.resolve(__dirname, './src/test-utils/integration-database-shim.ts'),
      },
      {
        find: 'next/navigation',
        replacement: path.resolve(__dirname, './src/test-utils/next-navigation-stub.ts'),
      },
      { find: '@', replacement: path.resolve(__dirname, './src') },
      { find: '@repo/ui', replacement: path.resolve(__dirname, '../../packages/ui/src') },
      { find: '@repo/lib', replacement: path.resolve(__dirname, '../../packages/lib/src') },
      { find: '@repo/themes', replacement: path.resolve(__dirname, '../../packages/themes/src') },
      { find: '@cms', replacement: path.resolve(__dirname, '../../cms') },
      { find: '@askable-cms', replacement: path.resolve(__dirname, './cms') },
    ],
  },
});
