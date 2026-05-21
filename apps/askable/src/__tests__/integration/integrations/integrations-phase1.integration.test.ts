/**
 * Phase 1 HTTP integration — Askable admin + internal worker routes (H13).
 *
 * Requires `INTEGRATIONS_PHASE1_INTEGRATION=1` and `DATABASE_URL`. Skipped in default CI.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import prisma from '@repo/database';
import {
  deletePhase1TenantFixtures,
  seedPhase1HubspotFixture,
} from '@repo/integrations/test-utils';
import { GET as getEligibleConnections } from '@/app/api/internal/integrations/eligible-connections/route';
import { POST as postPullSync } from '@/app/api/internal/integrations/pull-sync/route';
import { POST as postSchedulerTick } from '@/app/api/internal/integrations/scheduler-tick/route';
import { POST as postToolDispatch } from '@/app/api/internal/integrations/tool-dispatch/route';
import { GET as getScoping } from '@/app/api/askable/admin/integrations/scoping/[vendor]/route';

const run =
  process.env.INTEGRATIONS_PHASE1_INTEGRATION === `1` &&
  Boolean(process.env.DATABASE_URL?.trim());

const WORKER_SECRET = `int-p1-integration-test-secret`;

const adminSessionState = vi.hoisted(() => ({
  tenantId: ``,
}));

vi.mock(`@/lib/integrations/admin-session`, () => ({
  resolveAdminSession: vi.fn(async () => ({
    userId: `int-p1-user`,
    email: `int-p1@test.local`,
    tenantId: adminSessionState.tenantId,
    role: `admin`,
  })),
}));

function workerAuthHeaders(): Record<string, string> {
  return { Authorization: `Bearer ${WORKER_SECRET}` };
}

function workerGet(url: string) {
  return new NextRequest(url, {
    method: `GET`,
    headers: workerAuthHeaders(),
  });
}

function workerPost(url: string, body?: unknown) {
  return new NextRequest(url, {
    method: `POST`,
    headers: {
      'Content-Type': `application/json`,
      ...workerAuthHeaders(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe.skipIf(!run)(`Integrations Phase 1 HTTP (integration)`, () => {
  const suffix = randomUUID().replace(/-/g, ``).slice(0, 12);
  const tenantId = `intP1_http_${suffix}`;
  let fixture: Awaited<ReturnType<typeof seedPhase1HubspotFixture>>;

  beforeAll(async () => {
    process.env.PRISMA_REDIS_CACHE = `false`;
    process.env.INTEGRATION_WORKER_CRON_SECRET = WORKER_SECRET;
    adminSessionState.tenantId = tenantId;
    fixture = await seedPhase1HubspotFixture(prisma, tenantId);
  });

  afterAll(async () => {
    await deletePhase1TenantFixtures(prisma, tenantId);
    delete process.env.INTEGRATION_WORKER_CRON_SECRET;
  });

  it(`worker routes reject missing bearer`, async () => {
    const req = new NextRequest(
      `http://localhost/api/internal/integrations/eligible-connections?tenantId=${tenantId}&toolName=crm.contacts.read`,
    );
    const res = await getEligibleConnections(req);
    expect(res.status).toBe(401);
  });

  it(`GET eligible-connections returns seeded HubSpot connection`, async () => {
    const res = await getEligibleConnections(
      workerGet(
        `http://localhost/api/internal/integrations/eligible-connections?tenantId=${tenantId}&toolName=crm.contacts.read`,
      ),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { connections: Array<{ connectionId: string }> };
    };
    expect(json.success).toBe(true);
    expect(json.data.connections).toHaveLength(1);
    expect(json.data.connections[0]?.connectionId).toBe(fixture.connectionId);
  });

  it(`POST scheduler-tick returns tick summary without vendor I/O when cron not due`, async () => {
    await prisma.integrationProfile.updateMany({
      where: { connectionId: fixture.connectionId },
      data: { cron: `0 0 1 1 *` },
    });

    const res = await postSchedulerTick(
      workerPost(`http://localhost/api/internal/integrations/scheduler-tick`, {
        tickAt: `2026-06-15T12:00:00.000Z`,
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { dueJobs: number; executed: unknown[] };
    };
    expect(json.success).toBe(true);
    expect(json.data.dueJobs).toBe(0);
    expect(json.data.executed).toHaveLength(0);
  });

  it(`POST pull-sync returns 404 for unknown connection`, async () => {
    const res = await postPullSync(
      workerPost(`http://localhost/api/internal/integrations/pull-sync`, {
        tenantId,
        connectionId: `nonexistent-connection`,
        opId: `crm.contacts.read`,
        profileContentHash: fixture.profileContentHash,
        connectorVersion: fixture.connectorVersion,
        idempotencyKey: `pull:missing`,
      }),
    );
    expect(res.status).toBe(404);
  });

  it(`POST tool-dispatch returns 404 for unknown tool`, async () => {
    const res = await postToolDispatch(
      workerPost(`http://localhost/api/internal/integrations/tool-dispatch`, {
        tenantId,
        toolName: `not.a.real.tool`,
        args: {},
      }),
    );
    expect(res.status).toBe(404);
  });

  it(`GET admin scoping returns HubSpot CMS bundles when session is mocked`, async () => {
    const res = await getScoping(
      new NextRequest(
        `http://localhost/api/askable/admin/integrations/scoping/hubspot`,
        { headers: { Authorization: `Bearer mock-token` } },
      ),
      { params: Promise.resolve({ vendor: `hubspot` }) },
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      success: boolean;
      data: { vendor: string; bundles: unknown[] };
    };
    expect(json.success).toBe(true);
    expect(json.data.vendor).toBe(`hubspot`);
    expect(json.data.bundles.length).toBeGreaterThan(0);
  });
});
