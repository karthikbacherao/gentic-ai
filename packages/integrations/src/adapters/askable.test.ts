import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

import { createAskableHandlers } from './askable.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function mockContext(fetchImpl: typeof fetch): IntegrationRunContext {
  return {
    opId: `phone.call.trigger`,
    tenantId: `tenant-a`,
    connectionId: `conn-tel`,
    capabilityTier: 2,
    binding: {
      tenantId: `tenant-a`,
      connectionId: `conn-tel`,
      vendor: `askable`,
      secretRef: { secretResourceName: `r`, secretVersion: `1` },
      effectiveFieldMap: {},
      effectiveFilters: { defaultAgentId: `askable-demo-telephony` },
      profileContentHash: `hash-1`,
      connectorVersion: `askable-telephony@1.0.0`,
    },
    input: {},
    credentials: {
      getAuthHeaders: async () => ({
        Authorization: `Bearer tenant-token-abc123456789`,
      }),
    },
    http: { fetch: fetchImpl } as never,
    audit: { emitRunBoundary: async () => {} },
    adapters: {},
  };
}

describe(`Askable telephony adapter`, () => {
  const priorSecret = process.env.INTEGRATION_WORKER_CRON_SECRET;
  const priorBase = process.env.INTEGRATION_ASKABLE_BASE_URL;

  beforeEach(() => {
    process.env.INTEGRATION_WORKER_CRON_SECRET = `worker-secret-test`;
    process.env.INTEGRATION_ASKABLE_BASE_URL = `http://askable.test`;
  });

  afterEach(() => {
    if (priorSecret === undefined) {
      delete process.env.INTEGRATION_WORKER_CRON_SECRET;
    } else {
      process.env.INTEGRATION_WORKER_CRON_SECRET = priorSecret;
    }
    if (priorBase === undefined) {
      delete process.env.INTEGRATION_ASKABLE_BASE_URL;
    } else {
      process.env.INTEGRATION_ASKABLE_BASE_URL = priorBase;
    }
  });

  it(`triggers outbound call via internal route`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          callId: `CA123`,
          status: `queued`,
          call: { Sid: `CA123`, Status: `queued` },
        }),
        { status: 200 },
      ),
    );
    const ctx = mockContext(fetchImpl);
    const handlers = createAskableHandlers();
    const result = await handlers.triggerCallRaw!(ctx, {
      toE164: `+919876543210`,
      tenantToken: `tenant-token-abc123456789`,
      correlationId: `corr-1`,
    });
    expect(result.callId).toBe(`CA123`);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `http://askable.test/api/internal/integrations/telephony/outbound-call`,
        headers: expect.objectContaining({
          Authorization: `Bearer worker-secret-test`,
        }),
      }),
    );
  });

  it(`rejects mismatched tenantToken`, async () => {
    const fetchImpl = vi.fn();
    const ctx = mockContext(fetchImpl);
    const handlers = createAskableHandlers();
    await expect(
      handlers.triggerCallRaw!(ctx, {
        toE164: `+919876543210`,
        tenantToken: `wrong-token-abc123456789`,
      }),
    ).rejects.toThrow(/tenantToken/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
