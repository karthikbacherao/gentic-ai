import { NextRequest, NextResponse } from 'next/server';
import { authorizeExperimentLandingService } from '@/lib/experiments-landing/auth';
import { publishExperimentLanding } from '@/lib/experiments-landing/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  if (!authorizeExperimentLandingService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await publishExperimentLanding(id);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({ success: true, landing: result.landing }, { status: 202 });
}