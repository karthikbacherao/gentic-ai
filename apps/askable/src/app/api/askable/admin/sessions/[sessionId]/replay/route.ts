/**
 * Operator session replay read API (Phase 5).
 */

import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { buildSessionReplay } from '@/lib/multimodal/session-replay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isInternalServiceRequest(request: NextRequest): boolean {
  const expected = process.env.ASKABLE_INTERNAL_SERVICE_TOKEN?.trim();
  if (!expected) {
    return false;
  }
  const token = request.headers.get('x-askable-internal-token');
  return Boolean(token && token === expected);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  const adminSession = await resolveAdminSession(request);
  const internal = isInternalServiceRequest(request);
  if (!adminSession && !internal) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { sessionId } = await context.params;
  if (!sessionId?.trim()) {
    return NextResponse.json({ success: false, error: 'sessionId is required' }, { status: 400 });
  }

  const agentId = request.nextUrl.searchParams.get('agentId')?.trim() || undefined;
  const replay = await buildSessionReplay(sessionId, { agentId });
  if (!replay) {
    return NextResponse.json({ success: false, error: 'Session replay not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, replay });
}
