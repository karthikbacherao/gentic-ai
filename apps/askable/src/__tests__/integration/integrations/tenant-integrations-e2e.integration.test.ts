/**
 * Tenant E2E via Askable HTTP tool-dispatch (same probes as @repo/integrations).
 *
 * @see packages/integrations/docs/runbooks/tenant-integrations-e2e.md
 */
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import prisma from '@repo/database';
import {
  formatTenantE2eReport,
  listTenantConfiguredProbes,
  readTenantE2eEnvFromProcess,
  resolveTenantE2eProbeDecision,
  buildTenantE2eDispatchRequest,
} from '@repo/integrations/test-utils';
import { POST as postToolDispatch } from '@/app/api/internal/integrations/tool-dispatch/route';

const tenantId = process.env.INTEGRATIONS_E2E_TENANT_ID?.trim() ?? ``;

const run =
  process.env.INTEGRATIONS_TENANT_E2E === `1` &&
  Boolean(process.env.DATABASE_URL?.trim()) &&
  tenantId.length > 0;

function workerSecret(): string {

  const secret = process.env.INTEGRATION_WORKER_CRON_SECRET?.trim();
  if (!secret) {
    throw new Error(`INTEGRATION_WORKER_CRON_SECRET is required`);
  }
  return secret;

}

describe.skipIf(!run)(`Tenant integrations E2E (HTTP tool-dispatch)`, () => {
  it(
    `POST tool-dispatch succeeds for each runnable configured op`,
    async () => {
      process.env.PRISMA_REDIS_CACHE = `false`;
      const env = readTenantE2eEnvFromProcess();
      const probes = await listTenantConfiguredProbes(prisma, tenantId);
      if (probes.length === 0) {
        console.warn(
          `[tenant-integrations-e2e] No configured probes for tenant ${tenantId}; skipping (seed integrations or set INTEGRATIONS_E2E_TENANT_ID).`,
        );
        return;
      }

      const runId = Date.now().toString(36);
      const results: Array<{
        probe: (typeof probes)[0];
        status: `ok` | `skipped` | `failed`;
        reason?: string;
        error?: string;
      }> = [];

      for (const probe of probes) {
        const decision = resolveTenantE2eProbeDecision(probe, env);
        if (!decision.run) {
          results.push({
            probe,
            status: `skipped`,
            reason: decision.reason,
          });
          continue;
        }

        const request = await buildTenantE2eDispatchRequest({
          prisma,
          tenantId,
          probe,
          env,
          correlationId: `tenant-e2e-http:${runId}:${probe.opId}`,
        });

        const res = await postToolDispatch(
          new NextRequest(`http://localhost/api/internal/integrations/tool-dispatch`, {
            method: `POST`,
            headers: {
              Authorization: `Bearer ${workerSecret()}`,
              'Content-Type': `application/json`,
            },
            body: JSON.stringify({
              tenantId: request.tenantId,
              toolName: request.toolName,
              args: request.args,
              connectionId: request.connectionId,
              correlationId: request.correlationId,
            }),
          }),
        );

        if (!res.ok) {
          const body = await res.text();
          results.push({
            probe,
            status: `failed`,
            error: `HTTP ${res.status}: ${body.slice(0, 500)}`,
          });
          continue;
        }

        results.push({ probe, status: `ok` });
      }

      const report = {
        tenantId,
        configuredProbes: probes.length,
        ok: results.filter((r) => r.status === `ok`).length,
        skipped: results.filter((r) => r.status === `skipped`).length,
        failed: results.filter((r) => r.status === `failed`).length,
        results: results.map((row) => {
          if (row.status === `ok`) {
            return { probe: row.probe, status: `ok` as const, result: {} };
          }
          if (row.status === `skipped`) {
            return {
              probe: row.probe,
              status: `skipped` as const,
              reason: row.reason ?? ``,
            };
          }
          return {
            probe: row.probe,
            status: `failed` as const,
            error: row.error ?? ``,
          };
        }),
      };

      // eslint-disable-next-line no-console -- intentional E2E operator output
      console.log(formatTenantE2eReport(report));

      expect(report.failed).toBe(0);
      expect(report.ok).toBeGreaterThanOrEqual(
        Number.parseInt(process.env.INTEGRATIONS_E2E_MIN_OK ?? `1`, 10),
      );
    },
    300_000,
  );
});
