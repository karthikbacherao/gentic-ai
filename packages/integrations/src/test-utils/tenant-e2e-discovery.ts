/**
 * Discovers configured integration ops for a tenant (DB profile opConfigs).
 */

import type { PrismaClient } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';

import {
  PHASE1_OPERATION_IDS,
  type Phase1OperationId,
} from '../ops/phase1-operation-ids.js';
import { listIntegrationToolBindings } from '../skills/tool-registry.js';
import type { TenantOpProbe } from './tenant-e2e-types.js';

const phase1OpIdSet = new Set<string>(PHASE1_OPERATION_IDS);

/** Primary SkillsRegistry tool name per Phase 1 `opId` (no legacy aliases). */
const PRIMARY_TOOL_BY_OP_ID = new Map<string, string>(
  listIntegrationToolBindings()
    .filter((binding) => binding.toolName === binding.opId)
    .map((binding) => [binding.opId, binding.toolName]),
);

function isPhase1OpId(value: string): value is Phase1OperationId {

  return phase1OpIdSet.has(value);

}

/**
 * Lists one probe row per (connection, opId) for active connections with profiles.
 */
export async function listTenantConfiguredProbes(
  prisma: PrismaClient,
  tenantId: string,
): Promise<TenantOpProbe[]> {

  const rows = await prisma.integrationConnection.findMany({
    where: {
      tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
    },
    include: {
      profile: {
        include: {
          opConfigs: { select: { opId: true } },
        },
      },
    },
    orderBy: [{ vendor: `asc` }, { displayName: `asc` }],
  });

  const probes: TenantOpProbe[] = [];

  for (const row of rows) {
    const profile = row.profile;
    if (!profile) {
      continue;
    }

    const seenOps = new Set<string>();
    for (const cfg of profile.opConfigs) {
      if (seenOps.has(cfg.opId) || !isPhase1OpId(cfg.opId)) {
        continue;
      }
      const toolName = PRIMARY_TOOL_BY_OP_ID.get(cfg.opId);
      if (!toolName) {
        continue;
      }
      seenOps.add(cfg.opId);
      probes.push({
        connectionId: row.id,
        vendor: row.vendor,
        displayName: row.displayName,
        opId: cfg.opId,
        toolName,
        profileContentHash: profile.profileContentHash,
        connectorVersion: profile.connectorVersion,
      });
    }
  }

  return probes;

}
