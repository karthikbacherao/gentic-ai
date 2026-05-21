import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { IntegrationConnectionStatus } from '@repo/database/client';
import type { ProfileSaveInput } from '@repo/integrations/profile';

import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { upsertIntegrationProfile } from '@/lib/integrations/profile-repository';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

type RouteParams = { params: Promise<{ connectionId: string }> };

export async function PUT(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  const { connectionId } = await params;
  const connection = await prisma.integrationConnection.findFirst({
    where: {
      id: connectionId,
      tenantId: session.tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
    },
  });

  if (!connection) {
    return NextResponse.json({ error: `Not found` }, { status: 404 });
  }

  let body: ProfileSaveInput;
  try {
    body = (await request.json()) as ProfileSaveInput;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  try {
    const result = await upsertIntegrationProfile(
      session.tenantId,
      connectionId,
      connection.vendor,
      body,
    );
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }

}
