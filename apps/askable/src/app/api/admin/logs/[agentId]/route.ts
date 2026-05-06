import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

type Params = { params: Promise<{ agentId: string }> };

export async function GET(
  request: NextRequest,
  { params }: Params
): Promise<NextResponse> {
  try {
    const { agentId } = await params;
    const userId = request.nextUrl.searchParams.get('userId')?.trim() || '';
    const activityWhere: { agentId?: string; userId?: string } = {};
    const schedulerWhere: { agentId?: string; userId?: string } = {};

    if (agentId && agentId !== 'all') {
      activityWhere.agentId = agentId;
      schedulerWhere.agentId = agentId;
    }
    if (userId) {
      activityWhere.userId = userId;
      schedulerWhere.userId = userId;
    }

    const [activityRows, schedulerRows] = await Promise.all([
      prisma.askbAgentActivityLog.findMany({
        where: activityWhere,
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.askbAgentSchedulerLog.findMany({
        where: schedulerWhere,
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        activity: activityRows,
        scheduler: schedulerRows,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to load admin logs',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

