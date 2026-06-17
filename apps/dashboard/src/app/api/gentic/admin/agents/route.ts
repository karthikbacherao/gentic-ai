import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const limit = Math.min(
    100,
    Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50,
  );

  const agents = await prisma.askbAgent.findMany({
    where: { tenantId: auth.tenantId },
    orderBy: { updatedAt: 'desc' },
    take: limit,
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      configuration: true,
      knowledgeSourceIds: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    agents,
  });
}
