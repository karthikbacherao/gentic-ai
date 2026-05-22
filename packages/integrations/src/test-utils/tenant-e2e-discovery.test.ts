import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import prisma from '@repo/database';

import {
  deletePhase1TenantFixtures,
  seedPhase1HubspotFixture,
} from './phase1-integration-fixtures.js';
import { listTenantConfiguredProbes } from './tenant-e2e-discovery.js';

const hasDb = Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!hasDb)(`listTenantConfiguredProbes`, () => {
  const suffix = randomUUID().replace(/-/g, ``).slice(0, 12);
  const tenantId = `intP1_disc_${suffix}`;

  beforeAll(async () => {
    await seedPhase1HubspotFixture(prisma, tenantId);
  });

  afterAll(async () => {
    await deletePhase1TenantFixtures(prisma, tenantId);
  });

  it(`returns crm.contacts.read for seeded HubSpot profile`, async () => {
    const probes = await listTenantConfiguredProbes(prisma, tenantId);
    expect(probes).toHaveLength(1);
    expect(probes[0]).toMatchObject({
      vendor: `hubspot`,
      opId: `crm.contacts.read`,
      toolName: `crm.contacts.read`,
    });
  });
});
