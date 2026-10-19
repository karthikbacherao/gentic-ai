import { PrismaClient } from '@repo/database/client';

const globalStore = globalThis as typeof globalThis & {
  __genticPlatformPrisma?: PrismaClient;
};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

/**
 * Prisma + PgBouncer (transaction pooler, often :6543) needs `pgbouncer=true`
 * or prepared statements fail (`26000 prepared statement "sN" does not exist`).
 * Safe on direct connections too. Avoids `new URL()` so passwords with
 * reserved characters stay intact.
 */
export function withPrismaPgBouncerParams(rawUrl: string): string {
  let next = rawUrl.trim();
  if (!next) return next;
  if (!/[?&]pgbouncer=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}pgbouncer=true`;
  }
  if (!/[?&]connection_limit=/i.test(next)) {
    next = `${next}${next.includes('?') ? '&' : '?'}connection_limit=1`;
  }
  return next;
}

/**
 * Connection URL for platform `/db` ops.
 * Prefer dedicated PLATFORM_* URLs so product schemas (and bootstrap) do not
 * touch Askable's primary production database.
 */
export function resolvePlatformDatabaseUrl(): string {
  const raw =
    readEnv('PLATFORM_DATABASE_URL') ||
    readEnv('PLATFORM_DIRECT_URL') ||
    readEnv('DATABASE_URL') ||
    '';
  return raw ? withPrismaPgBouncerParams(raw) : '';
}

/** Prefer direct/session URL for DDL (bootstrap); fall back to pooler/app URL. */
export function resolvePlatformDirectUrl(): string {
  return (
    readEnv('PLATFORM_DIRECT_URL') ||
    readEnv('PLATFORM_DATABASE_URL') ||
    readEnv('DIRECT_URL') ||
    readEnv('DATABASE_URL') ||
    ''
  );
}

export function isPlatformDatabaseConfigured(): boolean {
  return Boolean(readEnv('PLATFORM_DATABASE_URL') || readEnv('PLATFORM_DIRECT_URL'));
}

/**
 * Prisma client bound to PLATFORM_DATABASE_URL / PLATFORM_DIRECT_URL
 * (falls back to Askable DATABASE_URL when PLATFORM_* is unset).
 */
export function getPlatformPrisma(): PrismaClient {
  if (globalStore.__genticPlatformPrisma) {
    return globalStore.__genticPlatformPrisma;
  }

  const url = resolvePlatformDatabaseUrl();
  if (!url) {
    throw new Error(
      'PLATFORM_DATABASE_URL (or PLATFORM_DIRECT_URL / DATABASE_URL) is required for platform db ops',
    );
  }

  globalStore.__genticPlatformPrisma = new PrismaClient({
    datasources: { db: { url } },
  });
  return globalStore.__genticPlatformPrisma;
}

/** One-off client on the direct URL — used for schema bootstrap DDL. */
export function createPlatformDirectPrisma(): PrismaClient {
  const url = resolvePlatformDirectUrl();
  if (!url) {
    throw new Error(
      'PLATFORM_DIRECT_URL (or PLATFORM_DATABASE_URL / DIRECT_URL) is required for platform db bootstrap',
    );
  }
  return new PrismaClient({
    datasources: { db: { url } },
  });
}

/** Test helper */
export function resetPlatformPrismaForTests(): void {
  const existing = globalStore.__genticPlatformPrisma;
  globalStore.__genticPlatformPrisma = undefined;
  void existing?.$disconnect().catch(() => undefined);
}
