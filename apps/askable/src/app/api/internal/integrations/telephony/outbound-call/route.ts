import { randomUUID } from 'node:crypto';

import { NextRequest, NextResponse } from 'next/server';
import { IntegrationConnectionStatus } from '@repo/database/client';
import prisma from '@repo/database';

import { triggerExotelOutboundCall } from '@/lib/integrations/exotel-outbound-call';
import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

/**
 * POST: Worker-only outbound telephony (H27 `phone.call.trigger`).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {

  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  let body: {
    tenantId?: string;
    connectionId?: string;
    toE164?: string;
    correlationId?: string;
    agentId?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  const { tenantId, connectionId, toE164, correlationId, agentId } = body;
  if (!tenantId || !connectionId || !toE164) {
    return NextResponse.json(
      { error: `tenantId, connectionId, and toE164 are required` },
      { status: 400 },
    );
  }

  const connection = await prisma.integrationConnection.findFirst({
    where: {
      id: connectionId,
      tenantId,
      vendor: `askable`,
      status: IntegrationConnectionStatus.ACTIVE,
    },
  });
  if (!connection) {
    return NextResponse.json(
      { error: `Active Askable telephony connection not found` },
      { status: 404 },
    );
  }

  try {
    const result = await triggerExotelOutboundCall({
      phoneNumber: toE164,
      agentId: agentId ?? `askable-demo-telephony`,
      correlationId,
    });
    return NextResponse.json({
      success: true,
      callId: result.callSid,
      status: result.status,
      call: result.raw,
      correlationId,
      changelogBatchId: randomUUID(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }

}
