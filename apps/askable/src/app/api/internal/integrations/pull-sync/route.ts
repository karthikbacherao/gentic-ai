import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { IntegrationConnectionStatus } from '@repo/database/client';
import type { PullSyncJobEnvelope } from '@repo/integrations/sync';

import { getIntegrationPullSyncStack } from '@/lib/integrations/pull-sync-stack';
import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

/**
 * POST: Execute one pull-sync job envelope on the worker (Design §14).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {

  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  let body: PullSyncJobEnvelope;
  try {
    body = (await request.json()) as PullSyncJobEnvelope;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  if (
    !body.tenantId ||
    !body.connectionId ||
    !body.opId ||
    !body.profileContentHash ||
    !body.connectorVersion ||
    !body.idempotencyKey
  ) {
    return NextResponse.json(
      { error: `Missing required envelope fields` },
      { status: 400 },
    );
  }

  const connection = await prisma.integrationConnection.findFirst({
    where: {
      id: body.connectionId,
      tenantId: body.tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
    },
  });

  if (!connection) {
    return NextResponse.json({ error: `Connection not found` }, { status: 404 });
  }

  try {
    const stack = getIntegrationPullSyncStack();
    const result = await stack.pullSyncExecutor.execute(
      body,
      connection.vendor,
    );
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }

}
