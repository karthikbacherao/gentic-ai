import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/super.ts', 'src/system.ts', 'src/worker.ts', 'src/wm-dispatch-bridge.ts'],
  format: ['cjs'],
  platform: 'node',
  target: 'node20',
  outDir: 'dist',
  clean: true,
  // Force bundling workspace deps like @repo/lib so runtime doesn't need TS sources.
  noExternal: [/.*/],
});
