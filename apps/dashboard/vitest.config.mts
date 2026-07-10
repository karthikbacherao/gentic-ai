import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: [
      'src/__tests__/unit/**/*.test.ts',
      'src/__tests__/integration/**/*.integration.test.ts',
    ],
    environmentMatchGlobs: [['src/__tests__/integration/**', 'node']],
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@repo/lib': path.resolve(__dirname, '../../packages/lib/src'),
      '@repo/database': path.resolve(__dirname, '../../packages/database/src'),
    },
  },
});
