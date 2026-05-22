import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { Prisma } from '@repo/database/client';
import { IntegrationConnectionStatus } from '@repo/database/client';
import { createIntegrationStack } from '@repo/integrations';
import { validateConnectionSecret } from '@repo/integrations/profile';

import { toConnectionListItem } from '@/lib/integrations/connection-dto';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { defaultConnectionKindForVendor } from '@/lib/integrations/vendor-meta';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

export async function GET(request: NextRequest): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  try {
    const rows = await prisma.integrationConnection.findMany({
      where: {
        tenantId: session.tenantId,
        status: IntegrationConnectionStatus.ACTIVE,
      },
      include: { profile: true },
      orderBy: { updatedAt: `desc` },
    });

    return NextResponse.json({
      success: true,
      data: rows.map(toConnectionListItem),
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === `P2021` || err.code === `P2022`)
    ) {
      return NextResponse.json(
        {
          error:
            `Integration tables are missing. Apply packages/database migrations ` +
            `(20260521043340_askable_integration_phase1_tables) then restart the app.`,
        },
        { status: 503 },
      );
    }
    throw err;
  }

}

export async function POST(request: NextRequest): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  let body: {
    vendor?: string;
    displayName?: string;
    apiKey?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  const vendor = body.vendor?.trim();
  const apiKey = body.apiKey?.trim();
  if (!vendor || !apiKey) {
    return NextResponse.json(
      { error: `vendor and apiKey are required` },
      { status: 400 },
    );
  }

  void defaultConnectionKindForVendor(vendor);

  const { connectionCredentials } = createIntegrationStack(prisma);

  try {
    const result = await connectionCredentials.persistValidatedSecret({
      tenantId: session.tenantId,
      vendor,
      displayName: body.displayName?.trim() || `${vendor} connection`,
      plaintext: apiKey,
      createdByUserId: session.userId,
      validate: (plaintext) => validateConnectionSecret(vendor, plaintext),
    });

    const row = await prisma.integrationConnection.findUniqueOrThrow({
      where: { id: result.connectionId },
      include: { profile: true },
    });

    return NextResponse.json({
      success: true,
      data: toConnectionListItem(row),
      keyFingerprintSuffix: result.keyFingerprintSuffix,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = message.includes(`rejected`) ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }

}
