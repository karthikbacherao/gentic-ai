import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import {
  getOpAccessForTool,
  listEligibleConnections,
  resolveIntegrationToolBinding,
} from '@repo/integrations/skills';

import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

/**
 * GET: List connections eligible for a tool/op (agent binding helper).
 *
 * Query: tenantId, toolName (or opId via toolName registry).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {

  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get(`tenantId`)?.trim();
  const toolName = searchParams.get(`toolName`)?.trim();

  if (!tenantId || !toolName) {
    return NextResponse.json(
      { error: `tenantId and toolName are required` },
      { status: 400 },
    );
  }

  const binding = resolveIntegrationToolBinding(toolName);
  if (!binding) {
    return NextResponse.json({ error: `Unknown tool` }, { status: 404 });
  }

  const access = getOpAccessForTool(binding.opId);
  if (!access) {
    return NextResponse.json({ error: `Unknown op` }, { status: 404 });
  }

  const connections = await listEligibleConnections(
    prisma,
    tenantId,
    binding.opId,
    access,
  );

  return NextResponse.json({
    success: true,
    data: {
      toolName,
      opId: binding.opId,
      connections,
      requiresExplicitConnectionId: connections.length > 1,
    },
  });

}
