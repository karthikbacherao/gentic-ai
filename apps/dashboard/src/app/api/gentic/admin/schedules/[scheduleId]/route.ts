/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/api/admin/schedules/[scheduleId]
 *
 * Wave 3 (P1X-1b): cancel a tenant schedule.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { cancelTaskSchedule } from '@/lib/gentic/schedules/task-schedule-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ scheduleId: string }> };

export async function PATCH(request: NextRequest, { params }: Params): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const body = await request.json().catch(() => ({}));
  if (body?.action !== 'cancel') {
    return NextResponse.json({ success: false, error: 'Unsupported action' }, { status: 400 });
  }

  const { scheduleId } = await params;
  const schedule = await cancelTaskSchedule(session.tenantId, scheduleId);
  if (!schedule) {
    return NextResponse.json({ success: false, error: 'Schedule not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, schedule });
}
