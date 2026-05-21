/**
 * Vitest integration setup — runs before test files load `@repo/database`.
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

process.env.PRISMA_REDIS_CACHE = `false`;

const askableRoot = path.resolve(__dirname, `../../../apps/askable`);
[path.resolve(__dirname, `../../..`), askableRoot].forEach((root) => {
  loadEnv({ path: path.join(root, `packages/database/.env.development`), quiet: true });
  loadEnv({ path: path.join(askableRoot, `.env.test`), override: true });
});

if (process.env.TEST_DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
