import { loadIntegrationEnv, logIntegrationEnvOnce } from '../src/test-utils/load-integration-env';
import { ensureTestDatabaseReady } from '../src/test-utils/test-database';
import { ensureHomepageDemoAgent } from './helpers/ensure-homepage-agent';

/** Warm DB + seed homepage demo agent before voice E2E (ws-session 404 when missing). */
export default async function globalSetup(): Promise<void> {
  loadIntegrationEnv();
  logIntegrationEnvOnce();
  await ensureTestDatabaseReady();
  await ensureHomepageDemoAgent();
}
