import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(root, '..');

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://prisma:prisma@localhost:5432/prisma?schema=gentic_studio';
}
if (!process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
}

const result = spawnSync('npx', ['prisma', 'generate', '--schema', 'prisma/schema.prisma'], {
  cwd: appRoot,
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status ?? 1);
