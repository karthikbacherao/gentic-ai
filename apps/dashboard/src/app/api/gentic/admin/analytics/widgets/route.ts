import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import {
  loadGenticWidgetEvents,
  loadGenticWidgetEventSummary,
} from '@/lib/gentic/admin/observability-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const eventType = request.nextUrl.searchParams.get('eventType') ?? undefined;
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '100', 10) || 100;

  const [events, summary] = await Promise.all([
    loadGenticWidgetEvents(auth.tenantId, { eventType, limit }),
    loadGenticWidgetEventSummary(auth.tenantId),
  ]);

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    events,
    summary,
  });
}
