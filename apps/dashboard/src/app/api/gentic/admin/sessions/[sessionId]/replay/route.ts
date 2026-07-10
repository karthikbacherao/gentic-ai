/**
 * Dashboard BFF — operator session replay for multimodal playground sessions.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { askableBaseUrl, askableInternalAuthHeaders } from '@/lib/gentic/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) {
    return auth;
  }

  const internalToken = process.env.ASKABLE_INTERNAL_SERVICE_TOKEN?.trim();
  if (!internalToken) {
    return NextResponse.json(
      {
        error:
          'Askable internal service token is not configured. Set ASKABLE_INTERNAL_SERVICE_TOKEN on dashboard and askable.',
      },
      { status: 503 },
    );
  }

  const { sessionId } = await context.params;
  if (!sessionId?.trim()) {
    return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
  }

  const agentId = request.nextUrl.searchParams.get('agentId')?.trim();
  const query = new URLSearchParams();
  if (agentId) {
    query.set('agentId', agentId);
  }
  const suffix = query.toString() ? `?${query.toString()}` : '';

  try {
    const upstream = await fetch(
      `${askableBaseUrl()}/api/askable/admin/sessions/${encodeURIComponent(sessionId)}/replay${suffix}`,
      {
        method: 'GET',
        headers: askableInternalAuthHeaders({
          'X-Askable-Dashboard-Tenant-Id': auth.tenantId,
        }),
      },
    );

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: typeof data.error === 'string' ? data.error : 'Failed to load session replay',
        },
        { status: upstream.status },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to reach Askable replay API',
      },
      { status: 502 },
    );
  }
}
