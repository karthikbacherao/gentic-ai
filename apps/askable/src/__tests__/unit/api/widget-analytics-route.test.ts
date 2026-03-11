import { describe, it, expect, vi, beforeEach } from 'vitest';

import { POST } from '@/app/api/widget/analytics/route';
import { createWidgetAnalyticsEvent } from '@/lib/analytics/widget-analytics';
import { getAgentConfigBySiteId, validateOrigin } from '@/lib/db/agentConfig';

vi.mock('@/lib/analytics/widget-analytics', () => ({
  createWidgetAnalyticsEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
  validateOrigin: vi.fn(),
}));

function buildRequest(body: unknown, origin: string | null = 'https://example.com') {
  return {
    headers: {
      get: (name: string) => {
        const key = name.toLowerCase();
        if (key === 'origin') {
          return origin;
        }
        if (key === 'user-agent') {
          return 'vitest-agent';
        }
        return null;
      },
    },
    json: async () => body,
  } as any;
}

describe('api/widget/analytics route', () => {
  const createEventMock = createWidgetAnalyticsEvent as unknown as ReturnType<
    typeof vi.fn
  >;
  const getAgentConfigMock = getAgentConfigBySiteId as unknown as ReturnType<
    typeof vi.fn
  >;
  const validateOriginMock = validateOrigin as unknown as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    getAgentConfigMock.mockResolvedValue({
      tenantId: 'tenant-1',
      userId: 'user-1',
      allowedDomains: ['example.com'],
    });
    validateOriginMock.mockReturnValue(true);
  });

  it('returns 400 when siteId is missing', async () => {
    const req = buildRequest({ eventType: 'widget_load', widgetType: 'askable-ws' });
    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });

  it('returns 400 when eventType is missing', async () => {
    const req = buildRequest({ siteId: 'site-1' });
    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });

  it('returns 400 when Origin header is missing', async () => {
    const req = buildRequest(
      { siteId: 'site-1', eventType: 'widget_load' },
      null as unknown as string,
    );
    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });

  it('returns 404 when agent config is not found', async () => {
    getAgentConfigMock.mockResolvedValueOnce(null);
    const req = buildRequest({
      siteId: 'missing-site',
      eventType: 'widget_load',
      widgetType: 'askable-ws',
    });
    const res = await POST(req as any);
    expect(res.status).toBe(404);
  });

  it('rejects when origin is not allowed', async () => {
    validateOriginMock.mockReturnValueOnce(false);
    const req = buildRequest({
      siteId: 'site-1',
      eventType: 'widget_load',
      widgetType: 'askable-ws',
    });
    const res = await POST(req as any);
    expect(res.status).toBe(403);
  });

  it('delegates to createWidgetAnalyticsEvent on success', async () => {
    const req = buildRequest({
      siteId: 'site-1',
      sessionId: 'sess-123',
      eventType: 'widget_load',
      widgetType: 'askable-ws-embed',
      properties: { pageUrl: 'https://example.com/page' },
    });

    const res = await POST(req as any);

    expect(res.status).toBe(200);
    expect(createEventMock).toHaveBeenCalledTimes(1);
    expect(createEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        askbAgentId: 'site-1',
        sessionId: 'sess-123',
        widgetType: 'askable-ws-embed',
        eventType: 'widget_load',
      }),
    );
  });
});

