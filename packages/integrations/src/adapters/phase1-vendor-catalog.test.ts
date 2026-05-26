/**
 * H31 — mocked HTTP coverage for all Phase 1 live vendor adapters.
 */
import { describe, expect, it, vi } from 'vitest';

import { createCalendlyHandlers } from './calendly.js';
import { createCalComHandlers } from './cal-com.js';
import { createGoogleHandlers } from './google.js';
import { createHubspotHandlers } from './hubspot.js';
import { createLeadsquaredHandlers } from './leadsquared.js';
import { createResendHandlers } from './resend.js';
import { createSalesforceHandlers } from './salesforce.js';
import { createSendgridHandlers } from './sendgrid.js';
import { createZohoHandlers } from './zoho.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function baseCtx(
  vendor: string,
  opId: string,
  fetchImpl: typeof fetch,
  extra?: Partial<IntegrationRunContext[`binding`]>,
): IntegrationRunContext {

  return {
    opId,
    tenantId: `tenant-a`,
    connectionId: `conn-1`,
    capabilityTier: 2,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-1`,
      vendor,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      profileContentHash: `h`,
      connectorVersion: `${vendor}@1.0.0`,
      ...extra,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({
        Authorization: `Bearer test-secret-token-value`,
      }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };

}

describe(`Phase 1 vendor catalog (H31)`, () => {
  it(`hubspot calendar meeting create/cancel`, async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: `meet-1` }), { status: 201 }),
      )
      .mockResolvedValueOnce(new Response(``, { status: 200 }));
    const ctx = baseCtx(`hubspot`, `calendar.meeting.create`, fetchImpl);
    const handlers = createHubspotHandlers();
    const created = await handlers.createMeetingRaw!(ctx, {
      title: `Sync`,
      startAt: `2026-06-01T10:00:00.000Z`,
      endAt: `2026-06-01T10:30:00.000Z`,
      timeZone: `UTC`,
    });
    expect(created.externalMeetingId).toBe(`meet-1`);
    ctx.opId = `calendar.meeting.cancel`;
    const cancelled = await handlers.cancelMeetingRaw!(ctx, {
      externalMeetingId: `meet-1`,
    });
    expect(cancelled.cancelled).toBe(true);
  });

  it(`salesforce Event create/delete`, async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: `00Uxx` }), { status: 201 }),
      )
      .mockResolvedValueOnce(new Response(``, { status: 200 }));
    const ctx = baseCtx(`salesforce`, `calendar.meeting.create`, fetchImpl, {
      effectiveFilters: {
        instanceUrl: `https://example.my.salesforce.com`,
      },
    });
    const handlers = createSalesforceHandlers();
    const created = await handlers.createMeetingRaw!(ctx, {
      title: `Demo`,
      startAt: `2026-06-01T10:00:00.000Z`,
      endAt: `2026-06-01T10:30:00.000Z`,
      timeZone: `UTC`,
    });
    expect(created.externalMeetingId).toBe(`00Uxx`);
    ctx.opId = `calendar.meeting.cancel`;
    await handlers.cancelMeetingRaw!(ctx, { externalMeetingId: `00Uxx` });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it(`leadsquared Leads.Get`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ ProspectID: `p1`, EmailAddress: `a@b.com` }]), {
        status: 200,
      }),
    );
    const ctx = baseCtx(`leadsquared`, `crm.contacts.read`, fetchImpl, {
      effectiveFilters: { apiHost: `https://api.leadsquared.com` },
    });
    ctx.credentials = {
      getAuthHeaders: async () => ({
        Authorization: `Bearer ${JSON.stringify({
          accessKey: `ak`,
          secretKey: `sk`,
        })}`,
      }),
    };
    const result = await createLeadsquaredHandlers().listContactsRaw!(ctx, {
      limit: 10,
    });
    expect(result.contacts).toHaveLength(1);
  });

  it(`zoho CRM list contacts`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ data: [{ id: `z1`, Email: `x@y.com` }] }),
        { status: 200 },
      ),
    );
    const ctx = baseCtx(`zoho`, `crm.contacts.read`, fetchImpl, {
      effectiveFilters: { apiDomain: `https://www.zohoapis.com` },
    });
    const result = await createZohoHandlers().listContactsRaw!(ctx, { limit: 5 });
    expect(result.contacts).toHaveLength(1);
    const call = fetchImpl.mock.calls[0][0] as { headers: Record<string, string> };
    expect(call.headers.Authorization).toMatch(/^Zoho-oauthtoken /);
  });

  it(`calendly invitee create`, async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            resource: {
              locations: [{ kind: `zoom_conference` }],
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            collection: [{ start_time: `2026-06-01T14:00:00.000000Z` }],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            resource: { event: `https://api.calendly.com/scheduled_events/evt1` },
          }),
          { status: 201 },
        ),
      );
    const ctx = baseCtx(`calendly`, `calendar.meeting.create`, fetchImpl, {
      effectiveFilters: {
        eventTypeUri: `https://api.calendly.com/event_types/et1`,
        defaultAttendeeEmail: `guest@example.com`,
      },
    });
    const result = await createCalendlyHandlers().createMeetingRaw!(ctx, {
      title: `Intro`,
      startAt: `2026-06-01T14:00:00.000Z`,
      endAt: `2026-06-01T14:30:00.000Z`,
      timeZone: `UTC`,
    });
    expect(result.externalMeetingId).toBe(`evt1`);
    const postCall = fetchImpl.mock.calls[2][0] as {
      method: string;
      body: string;
    };
    expect(postCall.method).toBe(`POST`);
    const posted = JSON.parse(postCall.body) as {
      start_time: string;
      location?: { kind: string };
    };
    expect(posted.start_time).toBe(`2026-06-01T14:00:00.000000Z`);
    expect(posted.location?.kind).toBe(`zoom_conference`);
  });

  it(`google gmail send with access token secret`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: `msg-1` }), { status: 200 }),
    );
    const ctx = baseCtx(`google`, `email.send`, fetchImpl, {
      effectiveFilters: {
        fromEmail: `bot@example.com`,
        gmailUserId: `bot@example.com`,
      },
    });
    ctx.credentials = {
      getAuthHeaders: async () => ({
        Authorization: `Bearer ${JSON.stringify({ accessToken: `ya29.test` })}`,
      }),
    };
    const result = await createGoogleHandlers().sendEmailRaw!(ctx, {
      to: [`u@example.com`],
      subject: `Hi`,
      bodyText: `Hello`,
    });
    expect(result.accepted).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining(`gmail.googleapis.com`),
      }),
    );
  });

  it(`sendgrid + resend + cal.com smoke`, async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(``, { status: 202 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: `re-1` }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { uid: `cal-uid` } }),
          { status: 201 },
        ),
      );
    const sgCtx = baseCtx(`sendgrid`, `email.send`, fetchImpl, {
      effectiveFilters: { fromEmail: `noreply@test.com` },
    });
    await createSendgridHandlers().sendEmailRaw!(sgCtx, {
      to: [`a@b.com`],
      subject: `S`,
      bodyText: `T`,
    });
    const reCtx = baseCtx(`resend`, `email.send`, fetchImpl, {
      effectiveFilters: { from: `onboarding@resend.dev` },
    });
    await createResendHandlers().sendEmailRaw!(reCtx, {
      to: [`a@b.com`],
      subject: `S`,
      bodyText: `T`,
    });
    const calCtx = baseCtx(`cal_com`, `calendar.meeting.create`, fetchImpl, {
      effectiveFilters: {
        eventTypeId: 1,
        defaultAttendeeEmail: `g@example.com`,
      },
    });
    const cal = await createCalComHandlers().createMeetingRaw!(calCtx, {
      title: `M`,
      startAt: `2026-06-01T10:00:00.000Z`,
      endAt: `2026-06-01T10:30:00.000Z`,
      timeZone: `UTC`,
    });
    expect(cal.externalMeetingId).toBe(`cal-uid`);
  });
});
