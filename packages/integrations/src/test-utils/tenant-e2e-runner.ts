/**
 * Runs live tool-dispatch probes for all configured ops on a tenant.
 */

import type { PrismaClient } from '@repo/database/client';

import type { IntegrationToolDispatcher } from '../skills/tool-dispatcher.js';
import { listTenantConfiguredProbes } from './tenant-e2e-discovery.js';
import {
  buildTenantE2eDispatchRequest,
  resolveMeetingExternalIdForVendor,
  resolveTenantE2eProbeDecision,
} from './tenant-e2e-probes.js';
import type {
  TenantE2eEnv,
  TenantE2eProbeResult,
  TenantE2eRunReport,
} from './tenant-e2e-types.js';

export type RunTenantIntegrationE2eOptions = {
  prisma: PrismaClient;
  tenantId: string;
  dispatcher: IntegrationToolDispatcher;
  env: TenantE2eEnv;
  correlationPrefix?: string;
};

/**
 * Dispatches one live probe per configured (connection, opId), skipping ops that
 * need mutation env vars when not set.
 */
export async function runTenantIntegrationE2e(
  options: RunTenantIntegrationE2eOptions,
): Promise<TenantE2eRunReport> {

  const {
    prisma,
    tenantId,
    dispatcher,
    env,
    correlationPrefix = `tenant-e2e`,
  } = options;

  const probes = await listTenantConfiguredProbes(prisma, tenantId);
  const results: TenantE2eProbeResult[] = [];
  const runId = Date.now().toString(36);
  const meetingIdByConnection = new Map<string, string>();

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

    if (probe.opId === `calendar.meeting.cancel`) {
      const fromCreate = meetingIdByConnection.get(probe.connectionId);
      const fromEnv = resolveMeetingExternalIdForVendor(env, probe.vendor);
      if (env.calendarAutoCancelFromCreate && !fromCreate && !fromEnv) {
        results.push({
          probe,
          status: `skipped`,
          reason:
            `calendar.meeting.create did not succeed for this connection; ` +
            `no booking id to cancel`,
        });
        continue;
      }
    }

    const correlationId = `${correlationPrefix}:${runId}:${probe.vendor}:${probe.opId}`;
    try {
      const meetingExternalIdOverride =
        probe.opId === `calendar.meeting.cancel` &&
        env.calendarAutoCancelFromCreate
          ? meetingIdByConnection.get(probe.connectionId)
          : undefined;

      const request = await buildTenantE2eDispatchRequest({
        prisma,
        tenantId,
        probe,
        env,
        correlationId,
        meetingExternalIdOverride,
      });
      const dispatch = await dispatcher.dispatch(request);
      if (
        probe.opId === `calendar.meeting.create` &&
        env.calendarAutoCancelFromCreate
      ) {
        const result = dispatch.result as {
          externalMeetingId?: string;
        } | null;
        const meetingId = result?.externalMeetingId?.trim();
        if (meetingId) {
          meetingIdByConnection.set(probe.connectionId, meetingId);
        }
      }
      results.push({
        probe,
        status: `ok`,
        result: dispatch.result,
      });
    } catch (err) {
      results.push({
        probe,
        status: `failed`,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const ok = results.filter((row) => row.status === `ok`).length;
  const skipped = results.filter((row) => row.status === `skipped`).length;
  const failed = results.filter((row) => row.status === `failed`).length;

  return {
    tenantId,
    configuredProbes: probes.length,
    ok,
    skipped,
    failed,
    results,
  };

}

/**
 * Prints a human-readable summary (vitest will surface console output on failure).
 */
export function formatTenantE2eReport(report: TenantE2eRunReport): string {

  const lines = [
    `Tenant ${report.tenantId}: ${report.configuredProbes} configured op(s) — ok=${report.ok} skipped=${report.skipped} failed=${report.failed}`,
  ];

  for (const row of report.results) {
    const label = `${row.probe.vendor}/${row.probe.opId} (${row.probe.connectionId})`;
    if (row.status === `ok`) {
      lines.push(`  OK   ${label}`);
    } else if (row.status === `skipped`) {
      lines.push(`  SKIP ${label} — ${row.reason}`);
    } else {
      lines.push(`  FAIL ${label} — ${row.error}`);
    }
  }

  return lines.join(`\n`);

}
