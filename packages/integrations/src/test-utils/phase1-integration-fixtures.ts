/**
 * Shared seed/cleanup helpers for Phase 1 integration tests (H13).
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import { validateAndHashProfileSave } from '../profile/validate-profile-save.js';

export type Phase1HubspotFixture = {
  connectionId: string;
  profileContentHash: string;
  connectorVersion: string;
};

/**
 * Seeds one active HubSpot connection + profile with `crm.contacts.read`.
 * Uses fake secret refs (no GCP/Vault I/O).
 */
export async function seedPhase1HubspotFixture(
  prisma: PrismaClient,
  tenantId: string,
  options?: { displayName?: string; cron?: string | null },
): Promise<Phase1HubspotFixture> {

  const validated = validateAndHashProfileSave(`hubspot`, {
    connectorVersion: `hubspot-crm@1.0.0`,
    cron: options?.cron ?? null,
    opConfigs: [{ opId: `crm.contacts.read`, fieldMap: {} }],
  });

  const connection = await prisma.integrationConnection.create({
    data: {
      tenantId,
      vendor: `hubspot`,
      displayName: options?.displayName ?? `Phase1 integration test`,
      secretResourceName: `projects/int-p1-test/secrets/${tenantId.slice(0, 24)}`,
      secretVersion: `latest`,
      keyFingerprintSuffix: `t3st`,
      status: IntegrationConnectionStatus.ACTIVE,
    },
  });

  const profile = await prisma.integrationProfile.create({
    data: {
      tenantId,
      connectionId: connection.id,
      profileContentHash: validated.profileContentHash,
      connectorVersion: validated.connectorVersion,
      cron: options?.cron ?? null,
      timeZone: `UTC`,
    },
  });

  await prisma.integrationProfileOpConfig.create({
    data: {
      tenantId,
      connectionId: connection.id,
      profileId: profile.id,
      opId: `crm.contacts.read`,
      fieldMap: {},
    },
  });

  return {
    connectionId: connection.id,
    profileContentHash: validated.profileContentHash,
    connectorVersion: validated.connectorVersion,
  };

}

/**
 * Removes all integration rows for a tenant (FK-safe order).
 */
export async function deletePhase1TenantFixtures(
  prisma: PrismaClient,
  tenantId: string,
): Promise<void> {

  const connections = await prisma.integrationConnection.findMany({
    where: { tenantId },
    select: { id: true },
  });
  const connectionIds = connections.map((c) => c.id);
  if (connectionIds.length === 0) {
    return;
  }

  await prisma.integrationAuditEvent.deleteMany({
    where: { tenantId },
  });
  await prisma.integrationChangelogFact.deleteMany({
    where: { tenantId },
  });
  await prisma.integrationSyncState.deleteMany({
    where: { tenantId },
  });
  await prisma.integrationProfileOpConfig.deleteMany({
    where: { tenantId },
  });
  await prisma.integrationProfile.deleteMany({
    where: { tenantId },
  });
  await prisma.integrationConnection.deleteMany({
    where: { tenantId },
  });

}
