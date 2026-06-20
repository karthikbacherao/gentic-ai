import { defineConfig } from 'vitest/config';
import path from 'node:path';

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
    testTimeout: 30000, // Longer timeout for regression tests
    hookTimeout: 180000, // DB + Redis setup (AS-PERF-2-1) can exceed default 10s
    setupFiles: [
      path.resolve(__dirname, './src/test-utils/setup-integration-env.ts'),
      path.resolve(__dirname, './src/test-utils/setup-integration-tests.ts'),
    ],
    exclude: ['**/node_modules/**', '**/dist/**', '**/__tests__/unit/**', '**/__tests__/integration/**'],
    // Run test files sequentially to avoid cross-file cleanup deleting data (e.g. agent, waitlist) before assertions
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
    },
  },
});
