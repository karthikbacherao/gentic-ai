import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { Prisma } from '@repo/database/client';

import { toIntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const connectionId = request.nextUrl.searchParams.get('connectionId')?.trim() || undefined;
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '100', 10) || 100;

  try {
    const rows = await prisma.integrationSyncState.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(connectionId ? { connectionId } : {}),
      },
      include: {
        connection: {
          select: { vendor: true, displayName: true },
        },
      },
      orderBy: [{ updatedAt: 'desc' }],
      take: Math.min(200, limit),
    });

    return NextResponse.json({
      success: true,
      data: rows.map(toIntegrationSyncStateRow),
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === 'P2021' || err.code === 'P2022')
    ) {
      return NextResponse.json(
        {
          error:
            'Integration tables are missing. Apply packages/database migrations ' +
            '(20260521043340_askable_integration_phase1_tables) then restart the app.',
        },
        { status: 503 },
      );
    }
    throw err;
  }
}
