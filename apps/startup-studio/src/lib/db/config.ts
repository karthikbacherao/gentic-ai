import { APP_PG_SCHEMA, APP_TENANT_ID, resolveAppTenantId } from '@/lib/constants';

export type DbMode = 'memory' | 'prisma';

export type DbConfig = {
  mode: DbMode;
  databaseUrl?: string;
  directUrl?: string;
  schemaName: string;
  appTenantId: string;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function getConfiguredSchemaName(): string {
  return readEnv('STARTUP_STUDIO_PG_SCHEMA') || APP_PG_SCHEMA;
}

export function getDbMode(): DbMode {
  const explicit = readEnv('STARTUP_STUDIO_DB_MODE');
  if (explicit === 'memory' || explicit === 'prisma') {
    return explicit;
  }
  return readEnv('DATABASE_URL') ? 'prisma' : 'memory';
}

/**
 * Prisma + PgBouncer (Supabase transaction pooler :6543) needs `pgbouncer=true`
 * or prepared statements collide (`42P05 prepared statement "s0" already exists`).
 * Avoids `new URL()` so passwords with reserved characters stay intact.
 */
export function resolvePrismaDatabaseUrl(rawUrl?: string): string | undefined {
  const url = (rawUrl ?? readEnv('DATABASE_URL'))?.trim();
  if (!url) return undefined;

  let next = url;
  if (!/[?&]pgbouncer=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}pgbouncer=true`;
  }
  // Transaction pooler: one client connection. Raise pool_timeout so concurrent
  // Next.js route handlers wait instead of failing at the default 10s.
  if (!/[?&]connection_limit=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}connection_limit=1`;
  }
  if (!/[?&]pool_timeout=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}pool_timeout=30`;
  }
  return next;
}

export function getDbConfig(): DbConfig {
  const databaseUrl = resolvePrismaDatabaseUrl(readEnv('DATABASE_URL'));
  const directUrl = readEnv('DIRECT_URL') || databaseUrl;

  return {
    mode: getDbMode(),
    databaseUrl,
    directUrl,
    schemaName: getConfiguredSchemaName(),
    appTenantId: resolveAppTenantId() || APP_TENANT_ID,
  };
}
