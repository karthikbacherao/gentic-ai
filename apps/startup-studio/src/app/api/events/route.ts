import { NextRequest, NextResponse } from 'next/server';
import { resolveAppTenantId } from '@/lib/constants';
import { getEventsService } from '@/lib/db';
import { eventSchema } from '@/lib/waitlist/schemas';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const raw = await request.text();
    if (!raw?.trim()) {
      return NextResponse.json({ error: 'Request body is required' }, { status: 400 });
    }

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
    }

    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid event payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const result = await getEventsService().track({
      tenantId: resolveAppTenantId(),
      sessionId: parsed.data.sessionId,
      eventType: parsed.data.eventType,
      eventName: parsed.data.eventName,
      path: parsed.data.path,
      referrer: parsed.data.referrer ?? request.headers.get('referer'),
      userAgent: request.headers.get('user-agent'),
      properties: parsed.data.properties ?? null,
    });

    if (result.success === false) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id: result.data.id }, { status: 201 });
  } catch (error) {
    console.error('events route error', error);
    return NextResponse.json({ error: 'Failed to track event' }, { status: 500 });
  }
}
