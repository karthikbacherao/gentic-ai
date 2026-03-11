import { NextRequest, NextResponse } from 'next/server';
import { createWidgetAnalyticsEvent } from '@/lib/analytics/widget-analytics';
import { getAgentConfigBySiteId, validateOrigin } from '@/lib/db/agentConfig';

export const runtime = 'nodejs';

function addCorsHeaders(response: NextResponse, origin: string | null): NextResponse {
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  } else {
    response.headers.set('Access-Control-Allow-Origin', '*');
  }
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Origin');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  return response;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');

  try {
    const body = await request.json();
    const {
      siteId,
      sessionId,
      eventType,
      widgetType,
      properties,
    } = body as {
      siteId?: string;
      sessionId?: string;
      eventType?: string;
      widgetType?: string;
      properties?: Record<string, unknown>;
    };

    // Lightweight server-side logging to confirm incoming analytics events.
    // Intentionally generic to avoid leaking sensitive payload details.
    // eslint-disable-next-line no-console
    console.log('[widget-analytics] Incoming event', {
      siteId,
      sessionId,
      eventType,
      widgetType,
      hasProperties: !!properties,
      origin,
    });

    if (!siteId || typeof siteId !== 'string') {
      const response = NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 },
      );
      return addCorsHeaders(response, origin);
    }

    if (!eventType || typeof eventType !== 'string') {
      const response = NextResponse.json(
        { error: 'eventType is required' },
        { status: 400 },
      );
      return addCorsHeaders(response, origin);
    }

    const normalizedWidgetType =
      typeof widgetType === 'string' && widgetType.trim().length > 0
        ? widgetType.trim()
        : 'askable-ws';

    if (!origin) {
      const response = NextResponse.json(
        { error: 'Origin header is required' },
        { status: 400 },
      );
      return addCorsHeaders(response, origin);
    }

    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      // eslint-disable-next-line no-console
      console.warn('[widget-analytics] Agent config not found or inactive', {
        siteId,
        origin,
      });
      const response = NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 },
      );
      return addCorsHeaders(response, origin);
    }

    const allowedDomains = agentConfig.allowedDomains || [];
    if (!validateOrigin(origin, allowedDomains)) {
      // eslint-disable-next-line no-console
      console.warn('[widget-analytics] Origin not allowed for analytics event', {
        siteId,
        origin,
        allowedDomains,
      });
      const response = NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 },
      );
      return addCorsHeaders(response, origin);
    }

    const baseProperties: Record<string, unknown> = {
      ...(properties || {}),
      origin,
      userAgent: request.headers.get('user-agent') || undefined,
    };

    await createWidgetAnalyticsEvent({
      tenantId: agentConfig.tenantId,
      userId: agentConfig.userId,
      askbAgentId: siteId,
      sessionId: sessionId ?? null,
      widgetType: normalizedWidgetType,
      eventType,
      properties: baseProperties,
    });

    // eslint-disable-next-line no-console
    console.log('[widget-analytics] Event stored successfully', {
      tenantId: agentConfig.tenantId,
      userId: agentConfig.userId,
      siteId,
      eventType,
      widgetType: normalizedWidgetType,
    });

    const response = NextResponse.json({ ok: true });
    return addCorsHeaders(response, origin);
  } catch (error: any) {
    // eslint-disable-next-line no-console
    console.error('[widget-analytics] Unexpected error handling analytics event', {
      errorMessage: error?.message,
    });

    const response = NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 },
    );
    return addCorsHeaders(response, origin);
  }
}

export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  const response = new NextResponse(null, { status: 200 });
  return addCorsHeaders(response, origin);
}

