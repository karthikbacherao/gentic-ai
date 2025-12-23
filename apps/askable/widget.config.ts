import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/widget/widget.ts'],
  format: ['iife'],
  outDir: 'public',
  outExtension: () => ({
    js: '.js',
  }),
  minify: true,
  sourcemap: false,
  clean: true,
  treeshake: true,
  // Mark Node.js built-ins as external to avoid bundling them
  external: ['stream', 'http', 'https', 'url', 'zlib', 'crypto', 'fs', 'fs/promises'],
  // Don't bundle @google/genai - it should work in browser
  noExternal: [],
  banner: {
    js: '/* Askable Voice AI Widget - Secure Client-Side Voice AI */',
  },
  esbuildOptions(options) {
    options.define = {
      ...options.define,
      'process.env.NODE_ENV': '"production"',
    };
    // Platform should be browser
    options.platform = 'browser';
  },
});

