/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/skills/connection-context
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import type { IntegrationOpAccess } from '../runner/contracts.js';
import {
  IntegrationConnectionAmbiguousError,
  IntegrationConnectionRequiredError,
  IntegrationProfileNotFoundError,
} from '../runner/errors.js';
import type { ResolvedConnectionContext } from './types.js';

/**
 * Resolves explicit connection + profile header for tool / WM dispatch (§11).
 *
 * @param prisma - Database client.
 * @param tenantId - Tenant scope.
 * @param opId - Target operation.
 * @param access - Op vendor allowlist.
 * @param connectionId - Explicit id from tool args (required when ambiguous).
 */
export async function resolveConnectionContext(
  prisma: PrismaClient,
  tenantId: string,
  opId: string,
  access: IntegrationOpAccess,
  connectionId?: string,
): Promise<ResolvedConnectionContext> {

  const resolvedId = await resolveConnectionId(
    prisma,
    tenantId,
    opId,
    access,
    connectionId,
  );

  const connection = await prisma.integrationConnection.findFirst({
    where: {
      id: resolvedId,
      tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
    },
    include: {
      profile: {
        include: { opConfigs: true },
      },
    },
  });

  const opConfig = connection?.profile?.opConfigs.find((row) => row.opId === opId);
  if (!connection?.profile || !opConfig) {
    throw new IntegrationProfileNotFoundError(resolvedId, opId);
  }

  if (!access.allowedVendors.includes(connection.vendor)) {
    throw new IntegrationProfileNotFoundError(resolvedId, opId);
  }

  return {
    connectionId: connection.id,
    vendor: connection.vendor,
    profileContentHash: connection.profile.profileContentHash,
    connectorVersion: connection.profile.connectorVersion,
  };

}

async function resolveConnectionId(
  prisma: PrismaClient,
  tenantId: string,
  opId: string,
  access: IntegrationOpAccess,
  connectionId?: string,
): Promise<string> {

  if (connectionId?.trim()) {
    return connectionId.trim();
  }

  const matches = await prisma.integrationConnection.findMany({
    where: {
      tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
      vendor: { in: [...access.allowedVendors] },
      profile: {
        opConfigs: { some: { opId } },
      },
    },
    select: { id: true },
  });

  if (matches.length === 1) {
    return matches[0].id;
  }
  if (matches.length === 0) {
    throw new IntegrationConnectionRequiredError(opId);
  }
  throw new IntegrationConnectionAmbiguousError(opId, matches.length);

}

/**
 * Lists active connections eligible for an op (agent binding UI).
 */
export async function listEligibleConnections(
  prisma: PrismaClient,
  tenantId: string,
  opId: string,
  access: IntegrationOpAccess,
): Promise<
  Array<{
    connectionId: string;
    vendor: string;
    displayName: string | null;
    profileContentHash: string;
    connectorVersion: string;
  }>
> {

  const rows = await prisma.integrationConnection.findMany({
    where: {
      tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
      vendor: { in: [...access.allowedVendors] },
      profile: {
        opConfigs: { some: { opId } },
      },
    },
    include: { profile: true },
  });

  return rows
    .filter((row) => row.profile)
    .map((row) => ({
      connectionId: row.id,
      vendor: row.vendor,
      displayName: row.displayName,
      profileContentHash: row.profile!.profileContentHash,
      connectorVersion: row.profile!.connectorVersion,
    }));

}
