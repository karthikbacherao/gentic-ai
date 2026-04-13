/**
 * Runs first in Vitest integration setup (before setup-integration-tests.ts).
 * Ensures `.env.test` overrides `.env` and that a single test DB URL drives both
 * `getTestPrisma()` and the shared `@repo/database` Prisma client (DATABASE_URL).
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

const roots = [path.resolve(__dirname, '../..'), process.cwd()];
for (const base of roots) {
  loadEnv({ path: path.join(base, '.env') });
  loadEnv({ path: path.join(base, '.env.local'), override: true });
  loadEnv({ path: path.join(base, '.env.test'), override: true });
}

if (process.env.TEST_DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
if (process.env.TEST_DIRECT_URL?.trim()) {
  process.env.DIRECT_URL = process.env.TEST_DIRECT_URL;
}

/** Log host:port only (no credentials) so mis-pointed Supabase URLs are obvious. */
function pgUrlHostPort(url: string | undefined): string {
  if (!url?.trim()) return '(unset)';
  const m = url.match(/@([^/?]+)/);
  return m?.[1] ?? '(parse error)';
}

console.log(
  `[integration-env] DATABASE_URL → ${pgUrlHostPort(process.env.DATABASE_URL)} · DIRECT_URL → ${pgUrlHostPort(process.env.DIRECT_URL)}`,
);
