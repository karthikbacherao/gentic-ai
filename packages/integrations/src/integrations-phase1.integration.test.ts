/**
 * Phase 1 DB integration — real Prisma, no vendor HTTP.
 *
 * Requires `INTEGRATIONS_PHASE1_INTEGRATION=1` and `DATABASE_URL`. Skipped in default CI.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import prisma from '@repo/database';
import { IntegrationCadenceScheduler } from './sync/cadence-scheduler.js';
import { listEligibleConnections, resolveConnectionContext } from './skills/connection-context.js';
import {
  getOpAccessForTool,
  resolveIntegrationToolBinding,
} from './skills/tool-registry.js';
import {
  deletePhase1TenantFixtures,
  seedPhase1HubspotFixture,
} from './test-utils/phase1-integration-fixtures.js';

const run =
  process.env.INTEGRATIONS_PHASE1_INTEGRATION === `1` &&
  Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!run)(`Integrations Phase 1 (integration)`, () => {
  const suffix = randomUUID().replace(/-/g, ``).slice(0, 12);
  const tenantId = `intP1_${suffix}`;
  let fixture: Awaited<ReturnType<typeof seedPhase1HubspotFixture>>;

  beforeAll(async () => {
    fixture = await seedPhase1HubspotFixture(prisma, tenantId);
  });

  afterAll(async () => {
    await deletePhase1TenantFixtures(prisma, tenantId);
  });

  it(`lists eligible connections after profile seed`, async () => {
    const binding = resolveIntegrationToolBinding(`crm.contacts.read`);
    expect(binding).toBeTruthy();
    const access = getOpAccessForTool(binding!.opId);
    expect(access).toBeTruthy();

    const rows = await listEligibleConnections(
      prisma,
      tenantId,
      binding!.opId,
      access!,
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]?.connectionId).toBe(fixture.connectionId);
    expect(rows[0]?.profileContentHash).toBe(fixture.profileContentHash);
  });

  it(`resolves connection context for explicit connectionId`, async () => {
    const access = getOpAccessForTool(`crm.contacts.read`)!;

    const ctx = await resolveConnectionContext(
      prisma,
      tenantId,
      `crm.contacts.read`,
      access,
      fixture.connectionId,
    );

    expect(ctx.connectionId).toBe(fixture.connectionId);
    expect(ctx.vendor).toBe(`hubspot`);
    expect(ctx.profileContentHash).toBe(fixture.profileContentHash);
  });

  it(`cadence scheduler skips pull ops when cron is not due`, async () => {
    await prisma.integrationProfile.update({
      where: { connectionId: fixture.connectionId },
      data: { cron: `0 0 1 1 *` },
    });
    await prisma.integrationSyncState.upsert({
      where: {
        integration_sync_state_connection_op: {
          connectionId: fixture.connectionId,
          opId: `crm.contacts.read`,
        },
      },
      create: {
        tenantId,
        connectionId: fixture.connectionId,
        opId: `crm.contacts.read`,
        lastSuccessAt: new Date(`2026-01-01T00:05:00.000Z`),
      },
      update: {
        lastSuccessAt: new Date(`2026-01-01T00:05:00.000Z`),
        lastError: null,
      },
    });

    const executor = { execute: vi.fn() };
    const scheduler = new IntegrationCadenceScheduler(prisma, executor as never);
    const result = await scheduler.runTick(new Date(`2026-06-15T12:00:00.000Z`));

    const callsForFixture = vi
      .mocked(executor.execute)
      .mock.calls.filter(([envelope]) => envelope.connectionId === fixture.connectionId);
    expect(callsForFixture).toHaveLength(0);

    expect(
      result.skipped.filter((row) => row.connectionId === fixture.connectionId),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          connectionId: fixture.connectionId,
          opId: `crm.contacts.read`,
          reason: `not_due`,
        }),
      ]),
    );
    expect(
      result.executed.filter((row) => row.connectionId === fixture.connectionId),
    ).toHaveLength(0);
  });
});
