import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const tenantId = auth.tenantId;
  const limit = Math.min(
    100,
    Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50,
  );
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
        sourceDocument: {
          select: {
            id: true,
            ingestProcessorRuns: {
              select: {
                processorKey: true,
                status: true,
                completedAt: true,
              },
              orderBy: { processorKey: 'asc' },
            },
          },
        },
      },
    }),
  );

  return NextResponse.json({ success: true, tenantId, jobs });
}
