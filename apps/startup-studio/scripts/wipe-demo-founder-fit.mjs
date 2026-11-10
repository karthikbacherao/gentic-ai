import { spawnSync } from 'node:child_process';
import { loadEnvFiles } from './load-env.mjs';

loadEnvFiles();
process.env.DIRECT_URL ||= process.env.DATABASE_URL;

if (!process.env.DIRECT_URL && !process.env.DATABASE_URL) {
  console.error(
    'DATABASE_URL (or DIRECT_URL) is missing. Run from apps/startup-studio after npm run env:init / with .env.development set.',
  );
  process.exit(1);
}

const result = spawnSync('npx', ['tsx', 'scripts/wipe-demo-founder-fit.ts'], {
  stdio: 'inherit',
  env: process.env,
  shell: true,
});

process.exit(result.status ?? 1);
