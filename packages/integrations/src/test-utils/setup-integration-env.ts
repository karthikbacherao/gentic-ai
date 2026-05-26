/**
 * Vitest integration setup — runs before test files load `@repo/database`.
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

process.env.PRISMA_REDIS_CACHE = `false`;

const askableRoot = path.resolve(__dirname, `../../../apps/askable`);
const databaseRoot = path.resolve(__dirname, `../../../packages/database`);

loadEnv({ path: path.join(databaseRoot, `.env`), quiet: true });
loadEnv({ path: path.join(databaseRoot, `.env.development`), quiet: true, override: true });
loadEnv({ path: path.join(askableRoot, `.env`), quiet: true });
loadEnv({ path: path.join(askableRoot, `.env.local`), quiet: true, override: true });
loadEnv({ path: path.join(askableRoot, `.env.test`), quiet: true, override: true });

if (process.env.TEST_DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
