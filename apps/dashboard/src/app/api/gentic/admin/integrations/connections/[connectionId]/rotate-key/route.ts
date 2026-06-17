import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { createIntegrationStack } from '@repo/integrations';
import { validateConnectionSecret } from '@repo/integrations/profile';

import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

type RouteParams = { params: Promise<{ connectionId: string }> };

export async function POST(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const { connectionId } = await params;
  const connection = await prisma.integrationConnection.findFirst({
    where: { id: connectionId, tenantId: session.tenantId },
  });
  if (!connection) {
    return NextResponse.json({ error: `Not found` }, { status: 404 });
  }

  let body: { apiKey?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  const apiKey = body.apiKey?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: `apiKey is required` }, { status: 400 });
  }

  const { connectionCredentials } = createIntegrationStack(prisma);
  try {
    const result = await connectionCredentials.rotateValidatedSecret({
      connectionId,
      tenantId: session.tenantId,
      vendor: connection.vendor,
      displayName: connection.displayName ?? connection.vendor,
      plaintext: apiKey,
      createdByUserId: session.userId,
      validate: (plaintext) =>
        validateConnectionSecret(connection.vendor, plaintext),
    });
    return NextResponse.json({
      success: true,
      keyFingerprintSuffix: result.keyFingerprintSuffix,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }

}
