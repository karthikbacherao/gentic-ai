/**
 * Live tenant integration E2E — discovers profile opConfigs and tool-dispatches each.
 *
 * Prerequisites:
 * - Connections + profiles saved in Admin for `INTEGRATIONS_E2E_TENANT_ID`
 * - Real secrets in GCP SM or Supabase Vault (`INTEGRATION_SECRET_BACKEND`)
 * - `INTEGRATION_GCP_PROJECT_ID` + ADC (or Vault) when resolving secrets
 *
 * Enable:
 *   INTEGRATIONS_TENANT_E2E=1
 *   INTEGRATIONS_E2E_TENANT_ID=askable-<your-user-id>
 *   DATABASE_URL=...
 *
 * Optional mutating probes:
 *   INTEGRATIONS_E2E_ALLOW_MUTATIONS=1
 *   INTEGRATIONS_E2E_EMAIL_TO=you@example.com
 *   INTEGRATIONS_E2E_CRM_EXTERNAL_ID=<vendor contact id>
 *   INTEGRATIONS_E2E_PHONE_E164=+1...
 *   INTEGRATIONS_E2E_MEETING_EXTERNAL_ID=<calendar event id>
 */
import { describe, expect, it } from 'vitest';
import prisma from '@repo/database';

import { createIntegrationPullSyncStack } from './factory/create-integration-pull-sync-stack.js';
import { formatTenantE2eReport, runTenantIntegrationE2e } from './test-utils/tenant-e2e-runner.js';
import { readTenantE2eEnvFromProcess } from './test-utils/tenant-e2e-probes.js';

const tenantId = process.env.INTEGRATIONS_E2E_TENANT_ID?.trim() ?? ``;

const run =
  process.env.INTEGRATIONS_TENANT_E2E === `1` &&
  Boolean(process.env.DATABASE_URL?.trim()) &&
  tenantId.length > 0;

describe.skipIf(!run)(`Tenant integrations E2E (live)`, () => {
  it(
    `runs a live probe per configured connection op (read-only by default)`,
    async () => {
      if (!process.env.INTEGRATION_WORKER_CRON_SECRET?.trim()) {
        process.env.INTEGRATION_WORKER_CRON_SECRET =
          `tenant-e2e-integration-worker-secret`;
      }

      const stack = createIntegrationPullSyncStack(prisma);
      const env = readTenantE2eEnvFromProcess();
      const report = await runTenantIntegrationE2e({
        prisma,
        tenantId,
        dispatcher: stack.toolDispatcher,
        env,
      });

      // eslint-disable-next-line no-console -- intentional E2E operator output
      console.log(formatTenantE2eReport(report));

      expect(
        report.configuredProbes,
        `No active connections with profile opConfigs for tenant "${tenantId}". ` +
          `Add integrations in Admin first.`,
      ).toBeGreaterThan(0);

      expect(report.failed).toBe(0);

      const minOk = Number.parseInt(
        process.env.INTEGRATIONS_E2E_MIN_OK ?? `1`,
        10,
      );
      expect(
        report.ok,
        `No probes executed successfully. Configure read ops (e.g. crm.contacts.read) ` +
          `or set mutation env vars (see packages/integrations/docs/runbooks/tenant-integrations-e2e.md). ` +
          `Skipped=${report.skipped}`,
      ).toBeGreaterThanOrEqual(minOk);
    },
    300_000,
  );
});
