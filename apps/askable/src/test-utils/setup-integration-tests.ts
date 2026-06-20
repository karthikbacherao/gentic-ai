import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { getTestPrisma as getTestPrismaFromDb, disconnectTestPrisma } from './test-database';

type TestPrisma = ReturnType<typeof getTestPrismaFromDb>;

// Load .env again in case config ran in another process or cwd differs (backup for workers).
const appRoot = path.resolve(__dirname, '../..');
[appRoot, process.cwd()].forEach((base) => {
  loadEnv({ path: path.join(base, '.env') });
  loadEnv({ path: path.join(base, '.env.local'), override: true });
  loadEnv({ path: path.join(base, '.env.test'), override: true });
});
if (process.env.TEST_DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
if (process.env.TEST_DIRECT_URL?.trim()) {
  process.env.DIRECT_URL = process.env.TEST_DIRECT_URL;
}

/**
 * Integration test setup for Askable v0.1
 *
 * This file provides:
 * - Test database connection (Prisma)
 * - Test data cleanup utilities
 * - Test environment configuration
 *
 * Note: For v0.1, we use the same database as development but with test-specific tenantIds.
 * In production CI, use a dedicated test database instance.
 */

// Test-specific tenant IDs to isolate test data
export const TEST_TENANT_IDS = {
  WAITLIST: 'test-waitlist-tenant',
  WEBSOCKET: 'test-ws-tenant',
  KNOWLEDGE: 'test-knowledge-tenant',
  EXOTEL: 'test-exotel-tenant',
  DASHBOARD: 'test-dashboard-tenant',
} as const;

export const getTestPrisma = getTestPrismaFromDb;

function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  if (e.code === 'P1001' || e.code === 'P1017') return true;
  const msg = String(e.message ?? '');
  return msg.includes("Can't reach database") || msg.includes('Server has closed the connection');
}

async function runCleanupDeletes(testPrisma: TestPrisma): Promise<void> {
  // Clean up waitlist entries with test email patterns (safe - only matches test emails)
  await testPrisma.waitlist.deleteMany({
    where: {
      OR: [
        { email: { contains: 'test-' } },
        { email: { contains: 'test-db-' } },
        { email: { contains: 'duplicate-' } },
        { email: { contains: 'metadata-' } },
        { email: { contains: 'CaseTest-' } },
        { email: { contains: 'voiceforme2e' } },
        { tenantId: { in: Object.values(TEST_TENANT_IDS) } },
      ],
    },
  });

  await testPrisma.askbAgent.deleteMany({
    where: {
      OR: [
        { tenantId: { in: Object.values(TEST_TENANT_IDS) } },
        { id: { startsWith: 'test-' } },
      ],
    },
  });

  await testPrisma.user.deleteMany({
    where: { email: { contains: 'test-' } },
  });

  await testPrisma.askbUserRole.deleteMany({
    where: {
      OR: [
        { email: { contains: 'test-' } },
        { tenantId: { in: Object.values(TEST_TENANT_IDS) } },
      ],
    },
  });
}

/**
 * Clean up test data after each test
 * Removes records with test tenantIds to prevent test pollution
 */
export async function cleanupTestData() {
  const attempt = async (): Promise<void> => {
    const testPrisma = getTestPrisma();
    await testPrisma.$connect();
    await runCleanupDeletes(testPrisma);
  };

  try {
    await attempt();
  } catch (error) {
    if (!isTransientDbError(error)) {
      console.error('Error cleaning up test data:', error);
      return;
    }
    console.warn(
      '[integration] cleanup: transient DB error (P1001/P1017); resetting Prisma client and retrying once',
    );
    await disconnectTestPrisma();
    try {
      await attempt();
    } catch (retryErr) {
      console.warn('[integration] cleanup skipped (non-fatal):', retryErr);
    }
  }
}

beforeAll(async () => {
  const testPrisma = getTestPrisma();

  const maxAttempts = 3;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await testPrisma.$connect();
      console.log('✅ Test database connected');
      return;
    } catch (error) {
      lastError = error;
      if (!isTransientDbError(error) || attempt === maxAttempts) {
        break;
      }
      console.warn(
        `[integration] DB connect attempt ${attempt}/${maxAttempts} failed (transient); retrying…`,
      );
      await disconnectTestPrisma();
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }

  const hint =
    '\n  Hint: Use a reachable Postgres URL. In apps/askable/.env.test set DATABASE_URL (or TEST_DATABASE_URL, copied to DATABASE_URL) and DIRECT_URL (or TEST_DIRECT_URL) for the same Supabase project/region as your staging DB. Ensure `.env.test` overrides a stale DATABASE_URL from `.env` (integration setup loads it with override).';
  console.error('❌ Failed to connect to test database:', lastError, hint);
  throw lastError;
});

afterAll(async () => {
  await cleanupTestData();
  await disconnectTestPrisma();
});

beforeEach(async () => {
  // Optional: Clean up before each test for complete isolation
  // Uncomment if you want fresh state for every test
  // await cleanupTestData();
});

afterEach(async () => {
  // Clean up after each test
  await cleanupTestData();
});
