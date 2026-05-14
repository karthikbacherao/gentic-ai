import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      // Source uses `*.js` specifiers for NodeNext; Vitest resolves tests against TS.
      [path.join(root, 'src/config.js')]: path.join(root, 'src/config.ts'),
    },
  },
});
