/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/api/admin/agents/[agentId]
 *
 * Wave 2 (P1X-2e): PATCH agent configuration with immutable version bump + actorUserId audit.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { Prisma } from '@repo/database/client';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import {
  assertUserMayAccessTenant,
  isAskableTenantId,
} from '@/lib/admin/tenant-registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().min(1).max(256).optional(),
  status: z.enum(['draft', 'active', 'inactive']).optional(),
  configuration: z.record(z.string(), z.unknown()).optional(),
  knowledgeSourceIds: z.array(z.string()).optional(),
});

/** Bump configurationVersion and record actorUserId on material configuration edits (P1X-2e). */
function bumpConfigurationVersion(
  existing: Record<string, unknown> | null,
  patch: Record<string, unknown>,
  actorUserId: string,
): Record<string, unknown> {
  const prior = existing && typeof existing === 'object' ? existing : {};
  const priorVersion =
    typeof prior.configurationVersion === 'number' && Number.isFinite(prior.configurationVersion)
      ? prior.configurationVersion
      : 0;
  return {
    ...prior,
    ...patch,
    configurationVersion: priorVersion + 1,
    actorUserId,
    updatedAt: new Date().toISOString(),
  };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ agentId: string }> },
): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { agentId } = await context.params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const existing = await prisma.askbAgent.findUnique({
    where: { id: agentId },
    select: {
      id: true,
      tenantId: true,
      userId: true,
      configuration: true,
    },
  });

  if (!existing) {
    return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 });
  }

  try {
    await assertUserMayAccessTenant(existing.tenantId, session.userId, session.email);
  } catch {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

  if (!isAskableTenantId(existing.tenantId) && existing.userId !== session.userId) {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

  const priorConfig =
    existing.configuration && typeof existing.configuration === 'object'
      ? (existing.configuration as Record<string, unknown>)
      : {};

  const configPatch =
    parsed.data.configuration && Object.keys(parsed.data.configuration).length > 0
      ? bumpConfigurationVersion(priorConfig, parsed.data.configuration, session.userId)
      : undefined;

  const updated = await prisma.askbAgent.update({
    where: { id: agentId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(configPatch ? { configuration: configPatch as Prisma.InputJsonValue } : {}),
      ...(parsed.data.knowledgeSourceIds
        ? { knowledgeSourceIds: parsed.data.knowledgeSourceIds }
        : {}),
    },
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      configuration: true,
      knowledgeSourceIds: true,
      updatedAt: true,
    },
  });

  await invalidateModelCache('askbAgent');

  return NextResponse.json({ success: true, agent: updated });
}
