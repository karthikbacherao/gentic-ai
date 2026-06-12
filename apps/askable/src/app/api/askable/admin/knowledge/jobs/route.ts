import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const requestedTenantId = request.nextUrl.searchParams.get('tenantId')?.trim();
  const tenantId = requestedTenantId || session.tenantId;

  try {
    await assertUserMayAccessTenant(tenantId, session.userId, session.email);
  } catch {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

  const limit = Math.min(100, Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50);
  const parentOnly = request.nextUrl.searchParams.get('parentOnly') === '1';

  const jobs = await prisma.askbIngestJob.findMany(
    prismaUncachedArgs({
      where: {
        tenantId,
        ...(parentOnly ? { parentJobId: null } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        jobType: true,
        status: true,
        parentJobId: true,
        sourceBindingId: true,
        payload: true,
        errorMessage: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
        updatedAt: true,
        crawlCheckpoint: {
          select: {
            status: true,
            siteRootUrl: true,
            pagesQueued: true,
            pagesCompleted: true,
          },
        },
        ingestArtifact: {
          select: {
            fileName: true,
            contentRef: true,
          },
        },
        _count: { select: { childJobs: true } },
      },
    }),
  );

  return NextResponse.json({ success: true, tenantId, jobs });
}
