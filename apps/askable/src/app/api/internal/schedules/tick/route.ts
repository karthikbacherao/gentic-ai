/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/api/internal/schedules/tick
 *
 * Wave 3 (P1X-1c): DB-backed scheduler tick (CronJob / super-pod).
 */

import { NextRequest, NextResponse } from 'next/server';
import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';
import { tickTaskSchedules } from '@/lib/schedules/task-schedule-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  let tickAt = new Date();
  try {
    const body = (await request.json()) as { tickAt?: string };
    if (body?.tickAt) {
      tickAt = new Date(body.tickAt);
    }
  } catch {
    // empty body ok
  }

  const result = await tickTaskSchedules(tickAt);
  return NextResponse.json({ success: true, data: result });
}
