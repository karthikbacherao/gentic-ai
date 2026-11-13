import { spawnSync } from 'node:child_process';
import { loadEnvFiles } from './load-env.mjs';

const { envName, loaded } = loadEnvFiles();
process.env.DIRECT_URL ||= process.env.DATABASE_URL;

if (!process.env.DIRECT_URL && !process.env.DATABASE_URL) {
  console.error(
    'DATABASE_URL (or DIRECT_URL) is missing. Run from apps/startup-studio with .env.development (or .env.local) set — same as db:migrate / db:seed.',
  );
  console.error(`APP_ENV=${envName}; loaded files: ${loaded.join(', ') || '(none)'}`);
  process.exit(1);
}

if (!process.env.LAUNCHOS_DATA_ENCRYPTION) {
  process.env.LAUNCHOS_DATA_ENCRYPTION = 'on';
}

const passthrough = process.argv.slice(2);
const result = spawnSync(
  'npx',
  ['tsx', 'scripts/backfill-at-rest-encryption.ts', ...passthrough],
  {
    stdio: 'inherit',
    env: process.env,
    shell: true,
  },
);

process.exit(result.status ?? 1);
