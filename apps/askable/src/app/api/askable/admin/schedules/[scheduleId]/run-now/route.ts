/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/api/admin/schedules/[scheduleId]/run-now
 *
 * Wave 3 (P1X-1b): manual run-now for operator verification.
 */

import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { workflowManagerInstanceDashboardUrl } from '@/lib/admin/service-urls';
import { runTaskScheduleNow } from '@/lib/schedules/task-schedule-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ scheduleId: string }> };

export async function POST(_request: NextRequest, { params }: Params): Promise<NextResponse> {
  const session = await resolveAdminSession(_request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { scheduleId } = await params;
  try {
    const outcome = await runTaskScheduleNow(session.tenantId, scheduleId);
    if (!outcome) {
      return NextResponse.json({ success: false, error: 'Schedule not found' }, { status: 404 });
    }
    if (outcome.error) {
      return NextResponse.json({ success: false, error: outcome.error }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      instanceId: outcome.instanceId,
      dashboardUrl: outcome.instanceId
        ? workflowManagerInstanceDashboardUrl(outcome.instanceId)
        : null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Run now failed',
      },
      { status: 422 },
    );
  }
}
