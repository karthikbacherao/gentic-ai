/**
 * Seed askable-homepage (and industry demo agents) into the integration/test DB.
 * Required for E2E ws-session on homepage v2 — returns 404 when the agent is missing.
 *
 * Usage: npm run test:e2e:seed-homepage-agent
 */
import { loadIntegrationEnv, logIntegrationEnvOnce } from '../src/test-utils/load-integration-env';
import { ensureTestDatabaseReady, disconnectTestPrisma } from '../src/test-utils/test-database';
import {
  ensureHomepageDemoAgent,
  HOMEPAGE_DEMO_AGENT_ID,
} from '../e2e/helpers/ensure-homepage-agent';
import { getTestPrisma } from '../src/test-utils/test-database';

async function main(): Promise<void> {
  loadIntegrationEnv();
  logIntegrationEnvOnce();
  await ensureTestDatabaseReady();
  await ensureHomepageDemoAgent();

  const agent = await getTestPrisma().askbAgent.findUnique({
    where: { id: HOMEPAGE_DEMO_AGENT_ID },
    select: { id: true, status: true, tenantId: true, name: true },
  });
  if (!agent || agent.status !== 'active') {
    throw new Error(`Failed to seed ${HOMEPAGE_DEMO_AGENT_ID}`);
  }
  console.log(`[e2e-seed] ✓ ${agent.id} (${agent.name}) status=${agent.status} tenant=${agent.tenantId}`);
}

main()
  .catch((error: unknown) => {
    console.error('[e2e-seed] FAILED:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectTestPrisma();
  });
