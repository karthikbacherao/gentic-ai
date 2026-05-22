import { randomUUID } from 'node:crypto';

import { NextRequest, NextResponse } from 'next/server';
import {
  IntegrationChangelogChangeType,
  IntegrationChangelogSource,
  IntegrationConnectionStatus,
} from '@repo/database/client';
import prisma from '@repo/database';
import { computePayloadFingerprint } from '@repo/integrations/sync';

import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

/**
 * POST: Worker-only transcription ingress (H27 `phone.transcription.accept`).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {

  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  let body: {
    tenantId?: string;
    connectionId?: string;
    callId?: string;
    profileContentHash?: string;
    transcriptSummary?: string;
    transcriptRef?: string;
    disposition?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  const {
    tenantId,
    connectionId,
    callId,
    profileContentHash,
    transcriptSummary,
    transcriptRef,
    disposition,
  } = body;

  if (!tenantId || !connectionId || !callId || !profileContentHash) {
    return NextResponse.json(
      {
        error:
          `tenantId, connectionId, callId, and profileContentHash are required`,
      },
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
    include: { profile: true },
  });

  if (!connection?.profile) {
    return NextResponse.json(
      { error: `Active Askable telephony connection not found` },
      { status: 404 },
    );
  }

  if (connection.profile.profileContentHash !== profileContentHash) {
    return NextResponse.json(
      { error: `profileContentHash mismatch` },
      { status: 409 },
    );
  }

  const record = {
    callId,
    transcriptSummary: transcriptSummary ?? null,
    transcriptRef: transcriptRef ?? null,
    disposition: disposition ?? null,
  };

  const changelogBatchId = randomUUID();
  await prisma.integrationChangelogFact.create({
    data: {
      tenantId,
      connectionId,
      opId: `phone.transcription.accept`,
      source: IntegrationChangelogSource.MANUAL,
      externalId: callId,
      changeType: IntegrationChangelogChangeType.UPSERT,
      profileContentHash,
      payloadFingerprint: computePayloadFingerprint(record),
      changelogBatchId,
    },
  });

  return NextResponse.json({
    accepted: true,
    callId,
    changelogBatchId,
  });

}
