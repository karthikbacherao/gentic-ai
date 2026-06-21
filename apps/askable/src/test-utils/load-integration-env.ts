/**
 * Single entry point for integration / E2E test environment variables.
 * Idempotent — safe to call from vitest config, setupFiles, Playwright, and getTestPrisma().
 *
 * Uses process.cwd()-relative paths only (no import.meta) so Playwright's CJS loader can import this.
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';

let loaded = false;
let logged = false;

/** Candidate app roots — Playwright/Vitest/npm usually run with cwd = apps/askable. */
function envSearchRoots(): string[] {
  const cwd = process.cwd();
  return [...new Set([
    cwd,
    path.join(cwd, 'apps/askable'),
    path.resolve(cwd, '..'),
    path.resolve(cwd, '../..'),
    path.resolve(cwd, '../../..'),
  ])];
}

export function loadIntegrationEnv(): void {
  if (loaded) return;
  loaded = true;

  const quiet = { quiet: true as const };
  const roots = envSearchRoots();
  for (const root of roots) {
    loadEnv({ ...quiet, path: path.join(root, '.env') });
    loadEnv({ ...quiet, path: path.join(root, '.env.local'), override: true });
    loadEnv({ ...quiet, path: path.join(root, '.env.test'), override: true });
  }

  if (process.env.TEST_DATABASE_URL?.trim()) {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  }
  if (process.env.TEST_DIRECT_URL?.trim()) {
    process.env.DIRECT_URL = process.env.TEST_DIRECT_URL;
  }

  if (process.env.DIRECT_URL?.trim()) {
    process.env.INTEGRATION_TEST_DATABASE_URL = process.env.DIRECT_URL;
  } else if (process.env.DATABASE_URL?.trim()) {
    process.env.INTEGRATION_TEST_DATABASE_URL = process.env.DATABASE_URL;
  }

  process.env.PRISMA_REDIS_CACHE = 'false';
}

/** Log Redis target host (from REDIS_URL or REDIS_HOST) without credentials. */
export function pgRedisHostPort(): string {
  const url = process.env.REDIS_URL?.trim();
  if (url) return pgUrlHostPort(url);
  const host = process.env.REDIS_HOST?.trim() || '127.0.0.1';
  const port = process.env.REDIS_PORT?.trim() || '6379';
  return `${host}:${port}`;
}

/** Log host:port only (no credentials) so mis-pointed Supabase URLs are obvious. */
export function pgUrlHostPort(url: string | undefined): string {
  if (!url?.trim()) return '(unset)';
  const m = url.match(/@([^/?]+)/);
  return m?.[1] ?? '(parse error)';
}

export function logIntegrationEnvOnce(): void {
  loadIntegrationEnv();
  if (logged) return;
  logged = true;
  console.log(
    `[integration-env] DATABASE_URL → ${pgUrlHostPort(process.env.DATABASE_URL)} · DIRECT_URL → ${pgUrlHostPort(process.env.DIRECT_URL)} · test client → ${pgUrlHostPort(process.env.INTEGRATION_TEST_DATABASE_URL)} · REDIS → ${pgRedisHostPort()}`,
  );
}

export function requireIntegrationDatabaseUrl(): string {
  loadIntegrationEnv();
  const url =
    process.env.INTEGRATION_TEST_DATABASE_URL ||
    process.env.TEST_DIRECT_URL ||
    process.env.DIRECT_URL ||
    process.env.TEST_DATABASE_URL ||
    process.env.DATABASE_URL;
  if (!url?.trim()) {
    throw new Error(
      'No database URL found. Set DATABASE_URL and DIRECT_URL in apps/askable/.env.test (or TEST_DATABASE_URL / TEST_DIRECT_URL).',
    );
  }
  return url;
}

/** Session/direct URL for Next dev server during E2E (avoids PgBouncer prepared-statement 42P05 on :6543). */
export function resolveE2eServerDatabaseUrl(): string | undefined {
  loadIntegrationEnv();
  const url =
    process.env.DIRECT_URL?.trim() ||
    process.env.TEST_DIRECT_URL?.trim() ||
    process.env.DATABASE_URL?.trim();
  return url || undefined;
}
