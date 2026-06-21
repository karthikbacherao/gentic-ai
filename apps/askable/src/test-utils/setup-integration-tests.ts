import { afterAll, afterEach, beforeAll } from 'vitest';
import {
  disconnectTestPrisma,
  ensureTestDatabaseReady,
  getTestPrisma as getTestPrismaFromDb,
  withDbRetry,
} from './test-database';

type TestPrisma = ReturnType<typeof getTestPrismaFromDb>;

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

async function runCleanupDeletes(testPrisma: TestPrisma): Promise<void> {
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
  try {
    await withDbRetry('integration cleanup', async () => {
      await runCleanupDeletes(getTestPrisma());
    });
  } catch (error) {
    console.warn('[integration] cleanup skipped (non-fatal):', error);
  }
}

/** Regression tests seed agents across multiple steps; skip integration per-test cleanup. */
function shouldRunIntegrationCleanupHooks(): boolean {
  return process.env.ASKABLE_TEST_SUITE !== 'regression';
}

if (shouldRunIntegrationCleanupHooks()) {
  beforeAll(async () => {
    await ensureTestDatabaseReady();
  }, 60_000);

  afterAll(async () => {
    await cleanupTestData();
    await disconnectTestPrisma();
  });

  afterEach(async () => {
    await cleanupTestData();
  });
}
