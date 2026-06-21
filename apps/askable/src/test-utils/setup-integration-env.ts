/**
 * Runs first in Vitest integration setup (before setup-integration-tests.ts).
 * Ensures `.env.test` overrides `.env` and that a single test DB URL drives both
 * `getTestPrisma()` and the shared `@repo/database` Prisma client (DATABASE_URL).
 */
import { loadIntegrationEnv, logIntegrationEnvOnce } from './load-integration-env';

loadIntegrationEnv();
logIntegrationEnvOnce();
