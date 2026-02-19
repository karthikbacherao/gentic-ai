import { defineConfig } from 'vitest/config';
import path from 'node:path';

/**
 * Vitest configuration for E2E tests using Stagehand
 * 
 * Stagehand requires special handling due to its dependencies on Playwright
 * and LLM providers. This config ensures proper module resolution.
 */
export default defineConfig({
  test: {
    name: 'e2e-stagehand',
    include: ['e2e/**/*stagehand*.spec.ts'],
    environment: 'node', // Use node environment for browser automation
    globals: true,
    testTimeout: 120000, // 2 minutes timeout for E2E tests
    // Exclude other test files
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/src/**',
      '**/*.test.ts',
      '**/*.integration.test.ts',
    ],
    // Run sequentially to avoid browser conflicts
    fileParallelism: false,
    pool: 'forks', // Use forks instead of threads for better isolation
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
  // Optimize dependencies for Stagehand
  optimizeDeps: {
    include: ['@browserbasehq/stagehand'],
    exclude: ['@google/genai'], // Exclude problematic packages
  },
  // Handle ES modules properly
  ssr: {
    noExternal: ['@browserbasehq/stagehand'],
  },
});
