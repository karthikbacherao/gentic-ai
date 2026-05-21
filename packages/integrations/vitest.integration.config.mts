import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';

[path.resolve(__dirname), path.resolve(__dirname, `../database`)].forEach(
  (root) => {
    loadEnv({ path: path.join(root, `.env`), quiet: true });
    loadEnv({ path: path.join(root, `.env.development`), override: true });
  },
);

export default defineConfig({
  test: {
    name: 'integrations-integration',
    environment: 'node',
    globals: false,
    include: ['src/**/*.integration.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
    setupFiles: [
      path.resolve(__dirname, './src/test-utils/setup-integration-env.ts'),
    ],
  },
});
