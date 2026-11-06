import { spawnSync } from 'node:child_process';
import { loadEnvFiles } from './load-env.mjs';

loadEnvFiles();

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error(
    'DATABASE_URL is required for db:push. Set it in .env.development / .env.production (APP_ENV).',
  );
  process.exit(1);
}

process.env.DIRECT_URL = process.env.DIRECT_URL?.trim() || databaseUrl;

const result = spawnSync(
  'npx',
  ['prisma', 'db', 'push', '--schema', 'prisma/schema.prisma'],
  {
    stdio: 'inherit',
    env: process.env,
    shell: true,
  },
);

process.exit(result.status ?? 1);
