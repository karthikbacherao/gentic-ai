import { resolveStudioTenantId } from '@/lib/constants';

export type DbMode = 'memory' | 'prisma';

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getDbMode(): DbMode {
  // Explicit escape hatch for local/tests that still set DATABASE_URL for agents.
  if (readEnv('STUDIO_FORCE_MEMORY') === 'true' || readEnv('STUDIO_FORCE_MEMORY') === '1') {
    return 'memory';
  }
  // Cloud Run / shared DB: never use process memory when a Postgres URL is configured.
  if (readEnv('DATABASE_URL')) {
    return 'prisma';
  }
  const explicit = readEnv('STUDIO_DB_MODE');
  if (explicit === 'memory' || explicit === 'prisma') return explicit;
  return 'memory';
}

export function getAppTenantId(): string {
  return readEnv('NEXT_PUBLIC_APP_TENANT_ID') || resolveStudioTenantId();
}

export function getConfiguredSchemaName(): string {
  return readEnv('STUDIO_PG_SCHEMA') || 'gentic_studio';
}

export function isDryRun(): boolean {
  const value = readEnv('STUDIO_DRY_RUN');
  if (value === 'false' || value === '0') return false;
  return true;
}

/**
 * Prisma + PgBouncer (transaction pooler) needs `pgbouncer=true` or prepared
 * statements collide (`42P05 prepared statement "s1" already exists`).
 * Safe on direct connections too (disables prepared statements).
 * Avoids `new URL()` so passwords with reserved characters stay intact.
 */
export function resolvePrismaDatabaseUrl(rawUrl?: string): string | undefined {
  const url = (rawUrl ?? readEnv('DATABASE_URL'))?.trim();
  if (!url) return undefined;

  let next = url;
  if (!/[?&]pgbouncer=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}pgbouncer=true`;
  }
  if (!/[?&]connection_limit=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}connection_limit=1`;
  }
  return next;
}
