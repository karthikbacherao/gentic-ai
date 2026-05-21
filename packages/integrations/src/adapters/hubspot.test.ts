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
});
