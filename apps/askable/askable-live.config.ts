import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/widget/askable-live.ts'],
  format: ['iife'],
  outDir: 'public',
  outExtension: () => ({
    js: '.js',
  }),
  minify: true,
  sourcemap: false,
  clean: true,
  treeshake: true,
  external: ['stream', 'http', 'https', 'url', 'zlib', 'crypto', 'fs', 'fs/promises'],
  noExternal: [], // Bundles @google/genai
  banner: {
    js: '/* Askable Voice AI Widget (Live API) - Simple Browser-Compatible Voice AI */',
  },
  esbuildOptions(options) {
    options.define = {
      ...options.define,
      'process.env.NODE_ENV': '"production"',
    };
    options.platform = 'browser';
  },
});

