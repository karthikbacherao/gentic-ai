/**
 * Test database connection (no Vitest dependency).
 * Use this from E2E tests or any context where Vitest is not available.
 * Integration tests use setup-integration-tests.ts which imports getTestPrisma from here.
 *
 * Uses a lightweight PrismaClient (no Redis extension). Prefer DIRECT_URL / TEST_DIRECT_URL
 * (session mode, port 5432) over the transaction pooler (6543) to avoid P1001/P1017 churn.
 */
import { PrismaClient } from '@repo/database/client';
import { requireIntegrationDatabaseUrl } from './load-integration-env';

let prisma: PrismaClient | null = null;

export function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string; name?: string };
  if (e.name === 'PrismaClientInitializationError') return true;
  if (e.code === 'P1001' || e.code === 'P1017') return true;
  const msg = String(e.message ?? '');
  return msg.includes("Can't reach database") || msg.includes('Server has closed the connection');
}

export function getTestPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      datasources: {
        db: { url: requireIntegrationDatabaseUrl() },
      },
    });
  }
  return prisma;
}

export async function disconnectTestPrisma(): Promise<void> {
  if (!prisma) return;
  try {
    await prisma.$disconnect();
  } catch {
    /* ignore */
  }
  prisma = null;
}

type DbRetryOptions = {
  maxAttempts?: number;
  baseDelayMs?: number;
};

/**
 * Retry Prisma operations when Supabase pooler returns transient P1001/P1017.
 * Resets the singleton client between attempts so the next call reconnects fresh.
 */
export async function withDbRetry<T>(
  label: string,
  fn: () => Promise<T>,
  options: DbRetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 2000;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isTransientDbError(error) || attempt === maxAttempts) {
        throw error;
      }
      console.warn(
        `[test-db] ${label}: transient DB error (attempt ${attempt}/${maxAttempts}); resetting client…`,
      );
      await disconnectTestPrisma();
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * attempt));
    }
  }

  throw lastError;
}

/** Warm up the test DB connection; use in regression/integration setupFiles. */
export async function ensureTestDatabaseReady(): Promise<void> {
  await withDbRetry('database warm-up', async () => {
    const client = getTestPrisma();
    await client.$queryRaw`SELECT 1`;
  });
}
