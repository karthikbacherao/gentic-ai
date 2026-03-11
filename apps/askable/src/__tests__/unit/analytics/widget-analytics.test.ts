import { describe, it, expect, vi, beforeEach } from 'vitest';

import prisma from '@repo/database';
import { createWidgetAnalyticsEvent } from '@/lib/analytics/widget-analytics';

vi.mock('@repo/database', () => {
  return {
    __esModule: true,
    default: {
      askbWidgetAnalyticsEvent: {
        create: vi.fn().mockResolvedValue(null),
      },
    },
  };
});

describe('widget analytics helper', () => {
  const mockPrisma = prisma as unknown as {
    askbWidgetAnalyticsEvent: { create: ReturnType<typeof vi.fn> };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates an AskbWidgetAnalyticsEvent row with provided fields', async () => {
    await createWidgetAnalyticsEvent({
      tenantId: 'tenant-1',
      userId: 'user-1',
      askbAgentId: 'agent-123',
      sessionId: 'sess-abc',
      widgetType: 'askable-ws',
      eventType: 'widget_load',
      properties: { pageUrl: 'https://example.com', referrer: 'https://ref.example.com' },
    });

    expect(mockPrisma.askbWidgetAnalyticsEvent.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.askbWidgetAnalyticsEvent.create).toHaveBeenCalledWith({
      data: {
        tenantId: 'tenant-1',
        userId: 'user-1',
        askbAgentId: 'agent-123',
        sessionId: 'sess-abc',
        widgetType: 'askable-ws',
        eventType: 'widget_load',
        properties: {
          pageUrl: 'https://example.com',
          referrer: 'https://ref.example.com',
        },
      },
    });
  });

  it('swallows errors from prisma and does not throw', async () => {
    mockPrisma.askbWidgetAnalyticsEvent.create.mockRejectedValueOnce(
      new Error('db unavailable'),
    );

    await expect(
      createWidgetAnalyticsEvent({
        tenantId: 'tenant-err',
        userId: 'user-err',
        widgetType: 'askable-ws',
        eventType: 'widget_load',
      }),
    ).resolves.toBeUndefined();
  });
});

