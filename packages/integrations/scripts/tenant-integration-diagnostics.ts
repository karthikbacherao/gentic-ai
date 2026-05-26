/**
 * Prints why a tenant has no runnable integration probes (CLI diagnostics).
 */
import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import { listTenantConfiguredProbes } from '../src/test-utils/tenant-e2e-discovery.js';

function databaseHostHint(): string {

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    return `(DATABASE_URL unset)`;
  }
  const match = url.match(/@([^/?]+)/);
  return match?.[1] ?? `(could not parse host from DATABASE_URL)`;

}

/**
 * Explains missing probes: wrong DB, wrong tenant, missing profile/opConfigs, soft-deleted connection.
 */
export async function printTenantIntegrationDiagnostics(
  prisma: PrismaClient,
  tenantId: string,
  requestedOpIds?: string[],
): Promise<void> {

  const host = databaseHostHint();
  const runnable = await listTenantConfiguredProbes(prisma, tenantId);

  const connections = await prisma.integrationConnection.findMany({
    where: { tenantId },
    include: {
      profile: {
        include: { opConfigs: { select: { opId: true } } },
      },
    },
    orderBy: { updatedAt: `desc` },
  });

  const lines: string[] = [
    `Diagnostics for tenant "${tenantId}"`,
    `DATABASE_URL host → ${host}`,
    ``,
    `Runnable probes (active connection + profile + opConfig): ${runnable.length}`,
  ];

  if (runnable.length > 0) {
    for (const probe of runnable) {
      lines.push(
        `  - ${probe.vendor} ${probe.opId} (connection ${probe.connectionId})`,
      );
    }
  }

  lines.push(``, `All connection rows for this tenantId: ${connections.length}`);

  if (connections.length === 0) {
    const samples = await prisma.integrationConnection.findMany({
      where: { status: IntegrationConnectionStatus.ACTIVE },
      select: { tenantId: true, vendor: true, id: true, displayName: true },
      take: 8,
      orderBy: { updatedAt: `desc` },
    });
    lines.push(
      ``,
      `No rows for "${tenantId}". Recent ACTIVE connections in this database:`,
    );
    if (samples.length === 0) {
      lines.push(`  (none — wrong DATABASE_URL or migrations not applied?)`);
    } else {
      for (const row of samples) {
        lines.push(
          `  - tenantId=${row.tenantId} vendor=${row.vendor} id=${row.id}`,
        );
      }
      lines.push(
        ``,
        `If your tenantId differs, fix INTEGRATIONS_DISPATCH_TENANT_ID or use the tenantId from Admin.`,
      );
    }
  } else {
    for (const row of connections) {
      const ops =
        row.profile?.opConfigs.map((cfg) => cfg.opId).join(`, `) ||
        `(no profile or no opConfigs)`;
      lines.push(
        `  - id=${row.id} vendor=${row.vendor} status=${row.status} profile=${row.profile ? `yes` : `NO`} ops=[${ops}]`,
      );
    }
    if (requestedOpIds && requestedOpIds.length > 0) {
      lines.push(``, `Requested ops: ${requestedOpIds.join(`, `)}`);
    }
    lines.push(
      `Fix: save profile in Admin with crm.contacts.read (and instanceUrl filters for Salesforce).`,
      `Connection must be ACTIVE (not soft-deleted).`,
    );
  }

  // eslint-disable-next-line no-console -- CLI diagnostics
  console.error(lines.join(`\n`));

}
