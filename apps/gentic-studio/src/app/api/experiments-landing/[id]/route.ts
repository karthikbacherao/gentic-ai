import { NextRequest, NextResponse } from 'next/server';
import { authorizeExperimentLandingService } from '@/lib/experiments-landing/auth';
import { getExperimentLanding } from '@/lib/experiments-landing/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  if (!authorizeExperimentLandingService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await getExperimentLanding(id);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({ success: true, landing: result.landing });
}