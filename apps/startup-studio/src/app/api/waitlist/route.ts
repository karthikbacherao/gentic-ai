import { NextRequest, NextResponse } from 'next/server';
import { resolveAppTenantId } from '@/lib/constants';
import { getEventsService, getWaitlistService } from '@/lib/db';
import { emailCaptureSchema, surveySchema } from '@/lib/waitlist/schemas';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function parseBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const raw = await request.text();
    if (!raw?.trim()) return null;
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Step 1 — capture email and open qualifier survey. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
  }

  const parsed = emailCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid email address is required', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const tenantId = resolveAppTenantId();
  const waitlist = getWaitlistService();
  const events = getEventsService();

  const result = await waitlist.createOrGet({
    tenantId,
    email: parsed.data.email,
    sessionId: parsed.data.sessionId,
    source: parsed.data.source ?? 'landing',
    metadata: {
      ...(parsed.data.metadata ?? {}),
      userAgent: request.headers.get('user-agent'),
      referrer: request.headers.get('referer'),
    },
  });

  if (result.success === false) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  const entry = result.data;
  await events.track({
    tenantId,
    sessionId: parsed.data.sessionId,
    eventType: 'email_submit',
    eventName: 'waitlist_email_captured',
    path: '/',
    referrer: request.headers.get('referer'),
    userAgent: request.headers.get('user-agent'),
    properties: {
      waitlistId: entry.id,
      status: entry.status,
    },
  });

  return NextResponse.json(
    {
      message: 'Email captured',
      id: entry.id,
      status: entry.status,
      surveyCompleted: Boolean(entry.surveyCompletedAt),
    },
    { status: 201 },
  );
}

/** Step 2 — save 3-question qualifier survey. */
export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
  }

  const parsed = surveySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid survey answers', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const tenantId = resolveAppTenantId();
  const waitlist = getWaitlistService();
  const events = getEventsService();

  const result = await waitlist.completeSurvey({
    tenantId,
    email: parsed.data.email,
    background: parsed.data.background,
    stage: parsed.data.stage,
    bottleneck: parsed.data.bottleneck,
    metadata: parsed.data.metadata ?? null,
  });

  if (result.success === false) {
    const status = result.error.includes('not found') ? 404 : 500;
    return NextResponse.json({ error: result.error }, { status });
  }

  const entry = result.data;
  await events.track({
    tenantId,
    sessionId: parsed.data.sessionId,
    eventType: 'survey_complete',
    eventName: 'qualifier_complete',
    path: '/',
    referrer: request.headers.get('referer'),
    userAgent: request.headers.get('user-agent'),
    properties: {
      waitlistId: entry.id,
      background: parsed.data.background,
      stage: parsed.data.stage,
      bottleneck: parsed.data.bottleneck,
    },
  });

  return NextResponse.json({
    message: 'Survey saved. You are on priority access.',
    id: entry.id,
    status: entry.status,
  });
}
