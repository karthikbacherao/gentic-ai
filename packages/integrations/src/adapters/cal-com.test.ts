import { describe, expect, it, vi } from 'vitest';

import { createCalComHandlers } from './cal-com.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `calendar.meeting.create`,
    tenantId: `tenant-a`,
    connectionId: `conn-cal`,
    capabilityTier: 3,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-cal`,
      vendor: `cal_com`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      effectiveFilters: {
        eventTypeId: 42,
        defaultAttendeeEmail: `guest@example.com`,
      },
      profileContentHash: `h`,
      connectorVersion: `cal-com@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({ Authorization: `Bearer cal_live_x` }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe(`Cal.com adapter`, () => {
  it(`creates booking via v2 API`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ data: { uid: `booking-uid-1`, status: `accepted` } }),
        { status: 201 },
      ),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createCalComHandlers();
    const result = await handlers.createMeetingRaw!(ctx, {
      title: `Demo`,
      startAt: `2026-06-01T10:00:00.000Z`,
      endAt: `2026-06-01T10:30:00.000Z`,
      timeZone: `UTC`,
    });
    expect(result.externalMeetingId).toBe(`booking-uid-1`);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `POST`,
        url: `https://api.cal.com/v2/bookings`,
        headers: expect.objectContaining({
          'cal-api-version': `2024-08-13`,
        }),
      }),
    );
  });

  it(`cancels booking by uid`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(``, { status: 200 }));
    const ctx = mockContext(fetchImpl);
    ctx.opId = `calendar.meeting.cancel`;
    const handlers = createCalComHandlers();
    const result = await handlers.cancelMeetingRaw!(ctx, {
      externalMeetingId: `booking-uid-1`,
      reason: `Customer requested`,
    });
    expect(result.cancelled).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `POST`,
        url: `https://api.cal.com/v2/bookings/booking-uid-1/cancel`,
      }),
    );
  });
});
