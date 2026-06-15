import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { workflowManagerInstanceDashboardUrl } from '@/lib/admin/service-urls';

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
    const scheduleWhere: { agentId?: string; userId?: string } = {};

    if (agentId && agentId !== 'all') {
      activityWhere.agentId = agentId;
      schedulerWhere.agentId = agentId;
      scheduleWhere.agentId = agentId;
    }
    if (userId) {
      activityWhere.userId = userId;
      schedulerWhere.userId = userId;
      scheduleWhere.userId = userId;
    }

    const [activityRows, schedulerRows, taskScheduleRows] = await Promise.all([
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
      prisma.askbTaskSchedule.findMany({
        where: scheduleWhere,
        orderBy: [{ nextRunAt: 'asc' }, { createdAt: 'desc' }],
        take: 100,
      }),
    ]);

    const taskSchedulesAsLogs = taskScheduleRows.map((row) => ({
      id: row.id,
      agentId: row.agentId ?? '',
      userId: row.userId ?? undefined,
      scheduleType: row.scheduleKind.toLowerCase(),
      status: row.status,
      runAt: (row.nextRunAt ?? row.runAt)?.toISOString(),
      createdAt: row.createdAt.toISOString(),
      lastRunInstanceId: row.lastRunInstanceId,
      dashboardUrl: row.lastRunInstanceId
        ? workflowManagerInstanceDashboardUrl(row.lastRunInstanceId)
        : null,
      workflowDefinitionKey: row.workflowDefinitionKey,
      source: 'task_schedule' as const,
    }));

    const legacyScheduler = schedulerRows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      runAt: row.runAt?.toISOString(),
      source: 'legacy_scheduler_log' as const,
    }));

    return NextResponse.json({
      success: true,
      data: {
        activity: activityRows,
        scheduler: [...taskSchedulesAsLogs, ...legacyScheduler],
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

