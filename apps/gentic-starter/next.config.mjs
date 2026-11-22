import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In the Gentic monorepo (`apps/<name>`), climb to the workspace root for file tracing.
// As a standalone GitHub/Vercel app, stay at this project — `../../` breaks Vercel
// (`/vercel/path0/vercel/path0/.next/...`).
const monorepoRoot = path.join(__dirname, '../..');
const isInMonorepo =
  fs.existsSync(path.join(monorepoRoot, 'turbo.json')) ||
  fs.existsSync(path.join(monorepoRoot, 'pnpm-workspace.yaml'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: isInMonorepo ? monorepoRoot : __dirname,
  // Runtime fs reads for LaunchOS homepage copy — include in Vercel/serverless traces.
  outputFileTracingIncludes: {
    '/*': ['./docs/product/homepage-copy.json', './public/homepage-copy.json'],
  },
  serverExternalPackages: ['@prisma/client', 'prisma'],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    return config;
  },
};

export default nextConfig;
