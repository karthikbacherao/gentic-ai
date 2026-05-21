import { describe, expect, it, vi } from 'vitest';

import { IntegrationConnectionStatus } from '@repo/database/client';

import { crmContactsReadAccess } from '../ops/crm/contacts-read.js';
import {
  IntegrationConnectionAmbiguousError,
  IntegrationConnectionRequiredError,
} from '../runner/errors.js';
import { listEligibleConnections, resolveConnectionContext } from './connection-context.js';

describe(`resolveConnectionContext`, () => {
  it(`resolves single eligible connection without explicit id`, async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn().mockResolvedValue([{ id: `only` }]),
        findFirst: vi.fn().mockResolvedValue({
          id: `only`,
          vendor: `hubspot`,
          profile: {
            profileContentHash: `sha256:x`,
            connectorVersion: `hubspot-crm@1.0.0`,
            opConfigs: [{ opId: `crm.contacts.read` }],
          },
        }),
      },
    };
    const ctx = await resolveConnectionContext(
      prisma as never,
      `t1`,
      `crm.contacts.read`,
      crmContactsReadAccess,
    );
    expect(ctx.connectionId).toBe(`only`);
  });

  it(`fails closed when multiple connections match`, async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn().mockResolvedValue([{ id: `a` }, { id: `b` }]),
        findFirst: vi.fn(),
      },
    };
    await expect(
      resolveConnectionContext(
        prisma as never,
        `t1`,
        `crm.contacts.read`,
        crmContactsReadAccess,
      ),
    ).rejects.toBeInstanceOf(IntegrationConnectionAmbiguousError);
  });

  it(`fails when no connections configured for op`, async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn(),
      },
    };
    await expect(
      resolveConnectionContext(
        prisma as never,
        `t1`,
        `crm.contacts.read`,
        crmContactsReadAccess,
      ),
    ).rejects.toBeInstanceOf(IntegrationConnectionRequiredError);
  });
});

describe(`listEligibleConnections`, () => {
  it(`returns profile metadata for binding UI`, async () => {
    const prisma = {
      integrationConnection: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: `c1`,
            vendor: `hubspot`,
            displayName: `HubSpot Prod`,
            profile: {
              profileContentHash: `sha256:a`,
              connectorVersion: `hubspot-crm@1.0.0`,
            },
          },
        ]),
      },
    };
    const rows = await listEligibleConnections(
      prisma as never,
      `t1`,
      `crm.contacts.read`,
      crmContactsReadAccess,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.displayName).toBe(`HubSpot Prod`);
  });
});
