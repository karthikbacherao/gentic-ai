/**
 * Dashboard BFF — mint multimodal playground WS sessions for operator preview.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import {
  askableBaseUrl,
  askableInternalAuthHeaders,
} from '@/lib/gentic/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const sessionBodySchema = z.object({
  siteId: z.string().min(1),
  fingerprint: z.string().min(1),
  language: z.string().optional(),
  playground: z.record(z.unknown()).optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) {
    return auth;
  }

  const parsed = sessionBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid session body' }, { status: 400 });
  }

  const agent = await prisma.askbAgent.findFirst({
    where: { id: parsed.data.siteId, tenantId: auth.tenantId },
    select: { id: true, status: true },
  });

  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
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

  const playground = {
    widgetType: 'askable-ws-multi',
    mode: 'live-api-text',
    ...(parsed.data.playground ?? {}),
  };

  try {
    const upstream = await fetch(`${askableBaseUrl()}/api/playground/ws-session`, {
      method: 'POST',
      headers: askableInternalAuthHeaders({
        'X-Askable-Session-Source': 'dashboard',
        'X-Askable-Dashboard-Tenant-Id': auth.tenantId,
      }),
      body: JSON.stringify({
        siteId: parsed.data.siteId,
        fingerprint: parsed.data.fingerprint,
        language: parsed.data.language,
        playground,
      }),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: typeof data.error === 'string' ? data.error : 'Failed to mint playground session',
          details: data.details,
        },
        { status: upstream.status },
      );
    }

    if (!data.wsUrl || !data.sessionId) {
      return NextResponse.json({ error: 'Invalid session response from Askable' }, { status: 502 });
    }

    return NextResponse.json({
      wsUrl: data.wsUrl,
      sessionId: data.sessionId,
      qualifier: data.qualifier,
      mode: data.mode,
      widgetType: data.widgetType,
      language: data.language,
      model: data.model,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to reach Askable session service', details: message },
      { status: 502 },
    );
  }
}
