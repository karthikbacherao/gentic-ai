import { describe, expect, it, vi } from 'vitest';

import { IntegrationAuditOutcome } from '@repo/database/client';

import { IntegrationOutboundError } from '../outbound/errors.js';
import { InMemoryIntegrationMetricsCollector } from '../outbound/metrics.js';
import type { IntegrationOperation } from './contracts.js';
import { IntegrationCapabilityTierExceededError } from './errors.js';
import { IntegrationRunner } from './integration-runner.js';

const TEST_OP: IntegrationOperation<{ limit: number }, { count: number }> = {
  opId: `crm.contacts.read`,
  access: {
    maxCapabilityTier: 2,
    allowedVendors: [`hubspot`],
  },
  run: async () => ({ count: 3 }),
};

function buildRunner(overrides?: {
  resolveRunScope?: () => Promise<unknown>;
  auditCreate?: ReturnType<typeof vi.fn>;
}) {

  const resolveRunScope = overrides?.resolveRunScope ??
    vi.fn().mockResolvedValue({
      connectionId: `conn-1`,
      vendor: `hubspot`,
      secretResourceName: `projects/p/secrets/s`,
      secretVersion: `latest`,
      profileContentHash: `sha256:abc`,
      connectorVersion: `hubspot-crm@1.0.0`,
      effectiveFieldMap: {},
    });
  const auditCreate = overrides?.auditCreate ?? vi.fn().mockResolvedValue({});
  const resolveSecret = vi.fn().mockResolvedValue({
    secretPlaintext: `key`,
  });
  const metrics = new InMemoryIntegrationMetricsCollector();
  const runner = new IntegrationRunner({
    prisma: {} as never,
    connectionCredentials: {
      resolveActiveConnectionSecret: resolveSecret,
    } as never,
    outbound: { fetch: vi.fn() } as never,
    audit: { emitRunBoundary: auditCreate },
    metrics,
    connectionResolver: { resolveRunScope } as never,
  });
  runner.register(TEST_OP);
  return { runner, auditCreate, metrics, resolveSecret };

}

describe('IntegrationRunner', () => {
  it('executes registered op and audits success', async () => {
    const { runner, auditCreate, metrics } = buildRunner();
    const result = await runner.executeRun({
      tenantId: `tenant-a`,
      opId: `crm.contacts.read`,
      connectionId: `conn-1`,
      profileContentHash: `sha256:abc`,
      input: { limit: 10 },
      correlationId: `corr-1`,
    });
    expect(result).toEqual({ count: 3 });
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: `success`,
        opId: `crm.contacts.read`,
        correlationId: `corr-1`,
      }),
    );
    expect([...metrics.counters.keys()].some((k) => k.startsWith(`run_complete`)))
      .toBe(true);
  });

  it('rejects tier above op ceiling', async () => {
    const { runner } = buildRunner();
    await expect(
      runner.executeRun({
        tenantId: `tenant-a`,
        opId: `crm.contacts.read`,
        connectionId: `conn-1`,
        profileContentHash: `sha256:abc`,
        input: { limit: 1 },
        capabilityTier: 4,
      }),
    ).rejects.toBeInstanceOf(IntegrationCapabilityTierExceededError);
  });

  it('audits failure with outbound error class', async () => {
    const failingOp: IntegrationOperation = {
      opId: `crm.contacts.read`,
      access: TEST_OP.access,
      run: async () => {
        throw new IntegrationOutboundError(
          `INTEGRATION_HTTP_401`,
          `auth`,
          `unauthorized`,
          { httpStatus: 401, vendorErrorCode: `HUBSPOT_AUTH` },
        );
      },
    };
    const auditCreate = vi.fn().mockResolvedValue({});
    const { runner } = buildRunner({ auditCreate });
    runner.register(failingOp);
    await expect(
      runner.executeRun({
        tenantId: `tenant-a`,
        opId: `crm.contacts.read`,
        connectionId: `conn-1`,
        profileContentHash: `sha256:abc`,
        input: {},
      }),
    ).rejects.toThrow();
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: `failure`,
        httpStatus: 401,
        vendorErrorCode: `HUBSPOT_AUTH`,
        errorClass: `auth`,
      }),
    );
  });
});

describe('IntegrationAuditService', () => {
  it('maps outcome to Prisma enum', async () => {
    const create = vi.fn().mockResolvedValue({});
    const { IntegrationAuditService } = await import(`./audit-service.js`);
    const audit = new IntegrationAuditService({
      integrationAuditEvent: { create },
    } as never);
    await audit.emitRunBoundary({
      tenantId: `t`,
      connectionId: `c`,
      opId: `op`,
      capabilityTier: 2,
      outcome: `success`,
      latencyMs: 12,
    });
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        outcome: IntegrationAuditOutcome.SUCCESS,
        latencyMs: 12,
      }),
    });
  });
});
