import { describe, expect, it, vi } from 'vitest';

import { createHubspotHandlers } from './hubspot.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `crm.contacts.read`,
    tenantId: `tenant-a`,
    connectionId: `conn-1`,
    capabilityTier: 1,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-1`,
      vendor: `hubspot`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      profileContentHash: `h`,
      connectorVersion: `hubspot-crm@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({ Authorization: `Bearer test-key` }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe('HubSpot adapter', () => {
  it('lists contacts via outbound client', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [{ id: `1`, properties: { email: `a@test.com` } }],
          paging: { next: { after: `cursor-2` } },
        }),
        { status: 200 },
      ),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createHubspotHandlers();
    const result = await handlers.listContactsRaw!(ctx, { limit: 10 });
    expect(result.contacts).toHaveLength(1);
    expect(result.nextCursor).toBe(`cursor-2`);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `GET`,
        url: expect.stringContaining(`api.hubapi.com`),
        vendor: `hubspot`,
      }),
    );
  });

  it('maps contact properties to canonical keys on read', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: `42`,
              properties: { email: `x@y.com`, firstname: `Pat` },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const ctx = mockContext(fetchImpl);
    ctx.binding.effectiveFieldMap = {
      email: `email`,
      firstName: `firstname`,
    };
    const handlers = createHubspotHandlers();
    const result = await handlers.listContactsRaw!(ctx, { limit: 5 });
    expect(result.contacts[0]).toMatchObject({
      externalId: `42`,
      email: `x@y.com`,
      firstName: `Pat`,
    });
  });

  it(`logs allowlisted fields as a Call on the contact timeline`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: `call-99` }), { status: 201 }),
    );
    const ctx = mockContext(fetchImpl);
    ctx.opId = `crm.contacts.update`;
    ctx.binding.writeAllowlist = [`callSummary`, `transcriptRef`];
    const handlers = createHubspotHandlers();
    await handlers.patchContactRaw!(ctx, {
      externalId: `42`,
      fields: {
        callSummary: `Follow-up scheduled`,
        transcriptRef: `Agent: Hello\nCustomer: Hi`,
      },
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `POST`,
        url: `${`https://api.hubapi.com`}/crm/v3/objects/calls`,
      }),
    );
    const body = JSON.parse(
      (fetchImpl.mock.calls[0][0] as { body: string }).body,
    ) as {
      properties: { hs_call_body: string; hs_call_title: string };
      associations: { to: { id: string } }[];
    };
    expect(body.properties.hs_call_title).toBe(`Follow-up scheduled`);
    expect(body.properties.hs_call_body).toContain(`Transcript:`);
    expect(body.associations[0].to.id).toBe(`42`);
  });

  it(`patches contact properties when logMode is contact`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(``, { status: 200 }));
    const ctx = mockContext(fetchImpl);
    ctx.opId = `crm.contacts.update`;
    ctx.binding.effectiveFilters = { logMode: `contact` };
    ctx.binding.effectiveFieldMap = { callSummary: `call_summary` };
    ctx.binding.writeAllowlist = [`callSummary`];
    const handlers = createHubspotHandlers();
    await handlers.patchContactRaw!(ctx, {
      externalId: `42`,
      fields: { callSummary: `Follow-up scheduled` },
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `PATCH`,
        body: JSON.stringify({
          properties: { call_summary: `Follow-up scheduled` },
        }),
      }),
    );
  });

  it('skips patch when no allowlisted fields remain', async () => {
    const fetchImpl = vi.fn();
    const ctx = mockContext(fetchImpl);
    ctx.opId = `crm.contacts.update`;
    ctx.binding.writeAllowlist = [`callSummary`];
    const handlers = createHubspotHandlers();
    const result = await handlers.patchContactRaw!(ctx, {
      externalId: `42`,
      fields: { callNotes: `ignored` },
    });
    expect(result.updated).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
