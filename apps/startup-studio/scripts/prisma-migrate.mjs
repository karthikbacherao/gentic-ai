import { spawnSync } from 'node:child_process';
import { loadEnvFiles } from './load-env.mjs';

loadEnvFiles();

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error(
    'DATABASE_URL is required for db:migrate. Set it in .env.development / .env.production (or APP_ENV). DIRECT_URL defaults to DATABASE_URL if omitted.',
  );
  process.exit(1);
}

process.env.DIRECT_URL = process.env.DIRECT_URL?.trim() || databaseUrl;

const result = spawnSync(
  'npx',
  ['prisma', 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'],
  {
    stdio: 'inherit',
    env: process.env,
    shell: true,
  },
);

process.exit(result.status ?? 1);
