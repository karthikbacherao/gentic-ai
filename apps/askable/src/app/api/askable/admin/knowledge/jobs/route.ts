import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { resolveAdminSession } from '@/lib/integrations/admin-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const limit = Math.min(100, Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50);
  const parentOnly = request.nextUrl.searchParams.get('parentOnly') === '1';

  const jobs = await prisma.askbIngestJob.findMany({
    where: {
      tenantId: session.tenantId,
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
      _count: { select: { childJobs: true } },
    },
  });

  return NextResponse.json({ success: true, jobs });
}
