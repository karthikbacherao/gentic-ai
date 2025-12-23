import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/widget/askable-native.tsx'],
  format: ['iife'],
  outDir: 'public',
  outExtension: () => ({
    js: '.js',
  }),
  minify: true,
  sourcemap: false,
  clean: false, // Don't clean to avoid removing other widget files
  treeshake: true,
  // Mark Node.js built-ins as external to avoid bundling them
  external: ['stream', 'http', 'https', 'url', 'zlib', 'crypto', 'fs', 'fs/promises'],
  // Bundle React and hooks - they're needed for this widget
  noExternal: ['react', 'react-dom', '@google/genai'],
  banner: {
    js: '/* Askable Voice AI Widget (Native) - Refactored with proper language reinitialization */',
  },
  esbuildOptions(options) {
    options.define = {
      ...options.define,
      'process.env.NODE_ENV': '"production"',
    };
    // Platform should be browser
    options.platform = 'browser';
    // JSX factory
    options.jsx = 'automatic';
  },
});

