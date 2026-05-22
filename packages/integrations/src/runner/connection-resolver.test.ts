import { describe, expect, it, vi } from 'vitest';

import { IntegrationConnectionStatus } from '@repo/database/client';

import { IntegrationConnectionResolver } from './connection-resolver.js';
import {
  IntegrationConnectionAmbiguousError,
  IntegrationProfileHashMismatchError,
} from './errors.js';

const ACCESS = {
  maxCapabilityTier: 2 as const,
  allowedVendors: [`hubspot`],
};

const BASE_INPUT = {
  tenantId: `tenant-a`,
  opId: `crm.contacts.read`,
  profileContentHash: `sha256:abc`,
  access: ACCESS,
};

function profileRow(overrides?: Partial<{
  hash: string;
  opId: string;
}>) {
  return {
    profileContentHash: overrides?.hash ?? `sha256:abc`,
    connectorVersion: `hubspot-crm@1.0.0`,
    opConfigs: [
      {
        opId: overrides?.opId ?? `crm.contacts.read`,
        fieldMap: { email: `email` },
        writeAllowlist: null,
      },
    ],
  };
}

describe('IntegrationConnectionResolver', () => {
  it('uses explicit connectionId', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: `conn-1`,
      vendor: `hubspot`,
      secretResourceName: `projects/p/secrets/s`,
      secretVersion: `latest`,
      profile: profileRow(),
    });
    const prisma = {
      integrationConnection: {
        findMany: vi.fn(),
        findFirst,
      },
    };
    const resolver = new IntegrationConnectionResolver(
      prisma as never,
    );
    const scope = await resolver.resolveRunScope({
      ...BASE_INPUT,
      connectionId: `conn-1`,
    });
    expect(scope.connectionId).toBe(`conn-1`);
    expect(scope.effectiveFieldMap).toEqual({
      email: `email`,
      firstName: `firstname`,
      lastName: `lastname`,
    });
  });

  it('applies default write allowlist for crm.contacts.update', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: `conn-1`,
      vendor: `hubspot`,
      secretResourceName: `r`,
      secretVersion: `1`,
      profile: {
        profileContentHash: `sha256:abc`,
        connectorVersion: `hubspot-crm@1.0.0`,
        opConfigs: [
          {
            opId: `crm.contacts.update`,
            fieldMap: {},
            writeAllowlist: null,
          },
        ],
      },
    });
    const prisma = {
      integrationConnection: {
        findMany: vi.fn(),
        findFirst,
      },
    };
    const resolver = new IntegrationConnectionResolver(prisma as never);
    const scope = await resolver.resolveRunScope({
      tenantId: `tenant-a`,
      opId: `crm.contacts.update`,
      profileContentHash: `sha256:abc`,
      access: ACCESS,
      connectionId: `conn-1`,
    });
    expect(scope.writeAllowlist).toContain(`callSummary`);
    expect(scope.effectiveFieldMap.callSummary).toBe(`call_summary`);
  });

  it('fails when profile hash mismatches', async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn(),
        findFirst: vi.fn().mockResolvedValue({
          id: `conn-1`,
          vendor: `hubspot`,
          secretResourceName: `r`,
          secretVersion: `1`,
          profile: profileRow({ hash: `sha256:other` }),
        }),
      },
    };
    const resolver = new IntegrationConnectionResolver(
      prisma as never,
    );
    await expect(
      resolver.resolveRunScope({
        ...BASE_INPUT,
        connectionId: `conn-1`,
      }),
    ).rejects.toBeInstanceOf(IntegrationProfileHashMismatchError);
  });

  it('fails closed on ambiguous connections', async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn().mockResolvedValue([
          { id: `c1` },
          { id: `c2` },
        ]),
        findFirst: vi.fn(),
      },
    };
    const resolver = new IntegrationConnectionResolver(
      prisma as never,
    );
    await expect(resolver.resolveRunScope(BASE_INPUT)).rejects.toBeInstanceOf(
      IntegrationConnectionAmbiguousError,
    );
    expect(prisma.integrationConnection.findMany).toHaveBeenCalledWith({
      where: {
        tenantId: `tenant-a`,
        status: IntegrationConnectionStatus.ACTIVE,
        vendor: { in: [`hubspot`] },
      },
      select: { id: true },
    });
  });
});
