import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { IntegrationConnectionStatus } from '@repo/database/client';
import { createIntegrationStack } from '@repo/integrations';

import { toConnectionListItem } from '@/lib/integrations/connection-dto';
import { resolveAdminSession } from '@/lib/integrations/admin-session';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

type RouteParams = { params: Promise<{ connectionId: string }> };

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  const { connectionId } = await params;
  const row = await prisma.integrationConnection.findFirst({
    where: {
      id: connectionId,
      tenantId: session.tenantId,
      status: IntegrationConnectionStatus.ACTIVE,
    },
    include: {
      profile: { include: { opConfigs: true } },
    },
  });

  if (!row) {
    return NextResponse.json({ error: `Not found` }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: {
      ...toConnectionListItem(row),
      profile: row.profile
        ? {
            id: row.profile.id,
            cron: row.profile.cron,
            timeZone: row.profile.timeZone,
            dedupeKeyTemplate: row.profile.dedupeKeyTemplate,
            profileContentHash: row.profile.profileContentHash,
            connectorVersion: row.profile.connectorVersion,
            opConfigs: row.profile.opConfigs.map((op) => ({
              opId: op.opId,
              fieldMap: op.fieldMap,
              filters: op.filters,
              writeAllowlist: op.writeAllowlist,
            })),
          }
        : null,
    },
  });

}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {

  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: `Unauthorized` }, { status: 401 });
  }

  const { connectionId } = await params;
  let body: { action?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  if (body.action !== `soft_delete`) {
    return NextResponse.json({ error: `Unsupported action` }, { status: 400 });
  }

  const { connectionCredentials } = createIntegrationStack(prisma);
  try {
    await connectionCredentials.softDeleteConnection(
      connectionId,
      session.tenantId,
    );
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 404 });
  }

}
