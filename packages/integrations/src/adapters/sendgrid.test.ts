import { describe, expect, it, vi } from 'vitest';

import { createSendgridHandlers } from './sendgrid.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `email.send`,
    tenantId: `tenant-a`,
    connectionId: `conn-sg`,
    capabilityTier: 2,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-sg`,
      vendor: `sendgrid`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      effectiveFilters: {
        fromEmail: `noreply@test.com`,
        fromName: `Askable`,
      },
      profileContentHash: `h`,
      connectorVersion: `sendgrid@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({ Authorization: `Bearer SG.test` }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe(`SendGrid adapter`, () => {
  it(`sends mail via v3 mail/send`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(``, { status: 202, headers: { 'x-message-id': `msg-1` } }),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createSendgridHandlers();
    const result = await handlers.sendEmailRaw!(ctx, {
      to: [`user@example.com`],
      subject: `Hello`,
      bodyText: `Hi there`,
    });
    expect(result.accepted).toBe(true);
    expect(result.messageId).toBe(`msg-1`);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `POST`,
        url: `https://api.sendgrid.com/v3/mail/send`,
        vendor: `sendgrid`,
      }),
    );
    const body = JSON.parse(
      (fetchImpl.mock.calls[0][0] as { body: string }).body,
    );
    expect(body.from.email).toBe(`noreply@test.com`);
    expect(body.personalizations[0].to[0].email).toBe(`user@example.com`);
  });
});
