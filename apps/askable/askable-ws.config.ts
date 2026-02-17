import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/widget/askable-ws.tsx'],
  format: ['iife'],
  outDir: 'public/versions/dev',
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
  noExternal: ['react', 'react-dom'],
  banner: {
    js: '/* Askable Voice AI Widget (WebSocket Proxy) - Backend processing with secure proxy */',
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

