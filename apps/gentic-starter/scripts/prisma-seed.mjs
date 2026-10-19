import { spawnSync } from 'node:child_process';
import { loadEnvFiles } from './load-env.mjs';

loadEnvFiles();
process.env.DIRECT_URL ||= process.env.DATABASE_URL;

const result = spawnSync('npx', ['tsx', 'prisma/seed.ts'], {
  stdio: 'inherit',
  env: process.env,
  shell: true,
});

process.exit(result.status ?? 1);
