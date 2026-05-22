import { describe, expect, it, vi } from 'vitest';

import { createSalesforceHandlers } from './salesforce.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `crm.contacts.read`,
    tenantId: `tenant-a`,
    connectionId: `conn-sf`,
    capabilityTier: 1,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-sf`,
      vendor: `salesforce`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: { email: `Email`, firstName: `FirstName` },
      effectiveFilters: {
        instanceUrl: `https://example.my.salesforce.com`,
      },
      profileContentHash: `h`,
      connectorVersion: `salesforce-rest@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({ Authorization: `Bearer sf-token` }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe(`Salesforce adapter`, () => {
  it(`queries contacts via SOQL`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          records: [
            { Id: `003xx`, Email: `a@b.com`, FirstName: `Ann`, attributes: {} },
          ],
        }),
        { status: 200 },
      ),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createSalesforceHandlers();
    const result = await handlers.listContactsRaw!(ctx, { limit: 5 });
    expect(result.contacts).toHaveLength(1);
    expect(result.contacts[0]).toMatchObject({
      externalId: `003xx`,
      email: `a@b.com`,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        method: `GET`,
        url: expect.stringContaining(`example.my.salesforce.com`),
      }),
    );
  });
});
