import { defineConfig } from 'tsup';
import { copyFileSync, existsSync } from 'fs';
import { join } from 'path';

export default defineConfig({
  entry: ['src/widget/askable-ws-multi.tsx'],
  format: ['iife'],
  outDir: 'public',
  outExtension: () => ({
    js: '.js',
  }),
  minify: true,
  sourcemap: false,
  clean: false,
  treeshake: true,
  external: ['stream', 'http', 'https', 'url', 'zlib', 'crypto', 'fs', 'fs/promises'],
  noExternal: ['react', 'react-dom', '@repo/lib'],
  banner: {
    js: '/* Askable WS Multi Widget — server-proxied Live API multimodal */',
  },
  esbuildOptions(options) {
    options.define = {
      ...options.define,
      'process.env.NODE_ENV': '"production"',
    };
    options.platform = 'browser';
    options.jsx = 'automatic';
    options.alias = {
      ...(options.alias || {}),
      '@': './src',
    };
  },
  onSuccess: async () => {
    const publicDir = join(process.cwd(), 'public');
    const candidates = [
      join(publicDir, 'askable-ws-multi.js'),
      join(publicDir, 'askable-ws-multi.global.js'),
    ];
    const built = candidates.find((path) => existsSync(path));
    const target = join(publicDir, 'askable-ws-multi.js');
    if (built && built !== target) {
      copyFileSync(built, target);
    }

    try {
      const processorSource = join(publicDir, 'audio-processor.js');
      const processorTarget = join(publicDir, 'askable-ws-multi-audio-processor.js');
      if (existsSync(processorSource)) {
        copyFileSync(processorSource, processorTarget);
      }
    } catch (error) {
      console.warn('⚠️ Could not copy audio-processor.js for askable-ws-multi:', error);
    }
  },
});
