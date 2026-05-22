import { describe, expect, it, vi } from 'vitest';

import { createResendHandlers } from './resend.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `email.send`,
    tenantId: `tenant-a`,
    connectionId: `conn-r`,
    capabilityTier: 2,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-r`,
      vendor: `resend`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      effectiveFilters: { from: `onboarding@resend.dev` },
      profileContentHash: `h`,
      connectorVersion: `resend@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({ Authorization: `Bearer re_test` }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe(`Resend adapter`, () => {
  it(`posts to /emails`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: `email-1` }), { status: 200 }),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createResendHandlers();
    const result = await handlers.sendEmailRaw!(ctx, {
      to: [`u@example.com`],
      subject: `Hi`,
      bodyText: `Hello`,
    });
    expect(result.accepted).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `https://api.resend.com/emails`,
        method: `POST`,
      }),
    );
  });
});
