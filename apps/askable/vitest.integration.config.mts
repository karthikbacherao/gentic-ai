import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    name: 'integration',
    include: ['src/__tests__/integration/**/*.integration.test.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 30000, // Longer timeout for integration tests
    setupFiles: [path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts')],
    // Exclude unit tests from integration test runs
    exclude: ['**/node_modules/**', '**/dist/**', '**/__tests__/unit/**'],
    // Run test files sequentially so afterEach cleanup in one file doesn't delete another file's data
    fileParallelism: false,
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
