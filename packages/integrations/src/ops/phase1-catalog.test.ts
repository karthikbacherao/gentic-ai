import { describe, expect, it, vi } from 'vitest';

import {
  PHASE1_OPERATION_IDS,
  PHASE1_OPERATIONS,
  crmContactsUpdateMutatingRetryPolicy,
  emailSendMutatingRetryPolicy,
  registerPhase1Operations,
} from './index.js';
import { IntegrationRunner } from '../runner/integration-runner.js';

describe('Phase 1 operation catalog', () => {
  it('lists seven stable op ids', () => {
    expect(PHASE1_OPERATION_IDS).toHaveLength(7);
    expect(PHASE1_OPERATIONS.map((o) => o.opId).sort()).toEqual(
      [...PHASE1_OPERATION_IDS].sort(),
    );
  });

  it('registers all ops on the runner', () => {
    const runner = new IntegrationRunner({
      prisma: {} as never,
      connectionCredentials: {} as never,
      outbound: { fetch: async () => new Response() } as never,
      audit: { emitRunBoundary: async () => {} },
      connectionResolver: {
        resolveRunScope: async () => ({
          connectionId: `c1`,
          vendor: `hubspot`,
          secretResourceName: `r`,
          secretVersion: `1`,
          profileContentHash: `h`,
          connectorVersion: `hubspot-crm@1.0.0`,
          effectiveFieldMap: {},
        }),
      },
    });
    registerPhase1Operations(runner);
    expect(runner.registry.listOpIds()).toHaveLength(7);
  });

  it('crm update allows bounded mutating retry', () => {
    expect(crmContactsUpdateMutatingRetryPolicy.allowRetry).toBe(true);
    expect(emailSendMutatingRetryPolicy.allowRetry).toBe(false);
  });

  it('hubspot crm read uses wired adapter (H7)', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );
    const runner = new IntegrationRunner({
      prisma: {} as never,
      connectionCredentials: {
        resolveActiveConnectionSecret: async () => ({
          secretPlaintext: `k`,
        }),
      } as never,
      outbound: { fetch: fetchImpl } as never,
      audit: { emitRunBoundary: async () => {} },
      connectionResolver: {
        resolveRunScope: async () => ({
          connectionId: `c1`,
          vendor: `hubspot`,
          secretResourceName: `r`,
          secretVersion: `1`,
          profileContentHash: `sha`,
          connectorVersion: `hubspot-crm@1.0.0`,
          effectiveFieldMap: {},
        }),
      },
    });
    registerPhase1Operations(runner);
    const result = await runner.executeRun({
      tenantId: `t`,
      opId: `crm.contacts.read`,
      connectionId: `c1`,
      profileContentHash: `sha`,
      capabilityTier: 1,
      input: {},
    });
    expect(result).toEqual({ contacts: [], nextCursor: undefined });
  });

  it(`salesforce crm read uses wired adapter (H15)`, async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ records: [] }), { status: 200 }),
    );
    const runner = new IntegrationRunner({
      prisma: {} as never,
      connectionCredentials: {
        resolveActiveConnectionSecret: async () => ({
          secretPlaintext: `sf-token`,
        }),
      } as never,
      outbound: { fetch: fetchImpl } as never,
      audit: { emitRunBoundary: async () => {} },
      connectionResolver: {
        resolveRunScope: async () => ({
          connectionId: `c1`,
          vendor: `salesforce`,
          secretResourceName: `r`,
          secretVersion: `1`,
          profileContentHash: `sha`,
          connectorVersion: `salesforce-rest@1.0.0`,
          effectiveFieldMap: { email: `Email` },
          effectiveFilters: {
            instanceUrl: `https://example.my.salesforce.com`,
          },
        }),
      },
    });
    registerPhase1Operations(runner);
    const result = await runner.executeRun({
      tenantId: `t`,
      opId: `crm.contacts.read`,
      connectionId: `c1`,
      profileContentHash: `sha`,
      capabilityTier: 1,
      input: {},
    });
    expect(result).toEqual({ contacts: [], nextCursor: undefined });
  });
});
