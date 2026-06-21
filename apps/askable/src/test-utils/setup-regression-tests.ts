import { afterAll, beforeAll } from 'vitest';
import {
  disconnectTestPrisma,
  ensureTestDatabaseReady,
  getTestPrisma,
  withDbRetry,
} from './test-database';

/**
 * Regression test setup — shares env/DB with integration tests but skips per-test
 * tenant cleanup so multi-step critical-path flows keep seeded agents.
 */
beforeAll(async () => {
  await ensureTestDatabaseReady();
}, 60_000);

afterAll(async () => {
  try {
    await withDbRetry('regression cleanup', async () => {
      const testPrisma = getTestPrisma();
      await testPrisma.waitlist.deleteMany({
        where: {
          OR: [
            { email: { contains: 'crit-path-' } },
            { email: { contains: 'regression-api-' } },
            { email: { contains: 'duplicate-' } },
          ],
        },
      });
      await testPrisma.askbAgent.deleteMany({
        where: {
          OR: [
            { id: { startsWith: 'crit-path-' } },
            { id: { startsWith: 'regression-api-' } },
          ],
        },
      });
    });
  } catch (error) {
    console.warn('[regression] cleanup skipped (non-fatal):', error);
  }
  await disconnectTestPrisma();
});
