import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { createIntegrationPullSyncStack } from '@repo/integrations';

import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

const stack = createIntegrationPullSyncStack(prisma);

/**
 * POST: WM / CronJob scheduler tick — run all due profile pull jobs (H9).
 */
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
    // empty body is fine — use now
  }

  const result = await stack.cadenceScheduler.runTick(tickAt);
  return NextResponse.json({ success: true, data: result });

}
