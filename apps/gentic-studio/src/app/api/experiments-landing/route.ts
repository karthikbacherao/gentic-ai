import { NextRequest, NextResponse } from 'next/server';
import { authorizeExperimentLandingService } from '@/lib/experiments-landing/auth';
import { createExperimentLandingSchema } from '@/lib/experiments-landing/schemas';
import { createExperimentLanding } from '@/lib/experiments-landing/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;

export async function POST(request: NextRequest) {
  if (!authorizeExperimentLandingService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = createExperimentLandingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || 'Invalid body' },
      { status: 400 },
    );
  }

  const result = await createExperimentLanding(parsed.data);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({ success: true, landing: result.landing }, { status: 201 });
}