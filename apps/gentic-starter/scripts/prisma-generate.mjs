import { spawnSync } from 'node:child_process';

process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/postgres';
process.env.DIRECT_URL ||= process.env.DATABASE_URL;

const result = spawnSync('npx', ['prisma', 'generate', '--schema', 'prisma/schema.prisma'], {
  stdio: 'inherit',
  env: process.env,
  shell: true,
});

process.exit(result.status ?? 1);
