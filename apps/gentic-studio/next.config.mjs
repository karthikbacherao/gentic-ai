import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // Keep Cursor SDK (and its .d.ts.map files) out of the webpack graph.
  serverExternalPackages: ['@prisma/client', 'prisma', '@cursor/sdk'],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    config.module.rules.push({
      test: /\.d\.ts\.map$/,
      type: 'asset/source',
    });
    return config;
  },
};

export default nextConfig;
