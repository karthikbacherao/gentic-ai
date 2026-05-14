import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
  assertCanRead: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
  assertCanRead: authMocks.assertCanRead,
}));

const redisMocks = vi.hoisted(() => ({
  tryPublishOrchestratorWake: vi.fn(),
}));

vi.mock('@/lib/wm-redis', () => ({
  tryPublishOrchestratorWake: redisMocks.tryPublishOrchestratorWake,
}));

const dispatchMocks = vi.hoisted(() => ({
  tryPublishStepDispatch: vi.fn(),
}));

vi.mock('@/lib/wm-dispatch', () => ({
  tryPublishStepDispatch: dispatchMocks.tryPublishStepDispatch,
}));

const prismaMock = vi.hoisted(() => ({
  askableWmInstance: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
  },
  askableWmDefinition: {
    findUnique: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { resetWmHttpMetricsForTests } from '@/lib/wm-metrics';
import { GET, POST } from './route';

const compiledSequential = {
  schemaVersion: 1 as const,
  compilerVersion: 'route-test',
  inputFormat: 'text' as const,
  steps: [{ stepId: 's1', order: 0, kind: 'sequential' as const }],
};

function postRequest(body: unknown, headers?: Record<string, string>) {
  return new NextRequest('http://localhost/api/v1/instances', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('GET /api/v1/instances', () => {
  beforeEach(() => {
    authMocks.assertCanRead.mockReset().mockReturnValue(null);
    prismaMock.askableWmInstance.findMany.mockReset();
  });

  it('returns 400 when tenantId query missing', async () => {
    const res = await GET(new NextRequest('http://localhost/api/v1/instances'));
    expect(res.status).toBe(400);
  });

  it('returns instances list', async () => {
    prismaMock.askableWmInstance.findMany.mockResolvedValue([{ id: 'i1', tenantId: 't1' }]);
    const res = await GET(new NextRequest('http://localhost/api/v1/instances?tenantId=t1'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { instances: unknown[] };
    expect(json.instances).toHaveLength(1);
  });
});

describe('POST /api/v1/instances', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    prismaMock.askableWmInstance.findFirst.mockReset();
    prismaMock.askableWmDefinition.findUnique.mockReset();
    prismaMock.$transaction.mockReset();
    redisMocks.tryPublishOrchestratorWake.mockReset().mockResolvedValue({ published: false });
    dispatchMocks.tryPublishStepDispatch.mockReset().mockResolvedValue({ published: false });
  });

  it('returns 400 on invalid body', async () => {
    const res = await POST(postRequest({}));
    expect(res.status).toBe(400);
  });

  it('returns 404 when definition missing', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(null);
    prismaMock.askableWmDefinition.findUnique.mockResolvedValue(null);
    const res = await POST(
      postRequest({
        tenantId: 't1',
        definitionKey: 'k',
        definitionVersion: 'v1',
      }),
    );
    expect(res.status).toBe(404);
  });

  it('returns deduped instance when idempotency key matches', async () => {
    const existing = { id: 'existing', tenantId: 't1', status: 'RUNNING' };
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(existing);
    const res = await POST(
      postRequest(
        {
          tenantId: 't1',
          definitionKey: 'k',
          definitionVersion: 'v1',
          idempotencyKey: 'idem-1',
        },
        { 'idempotency-key': 'idem-1' },
      ),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { deduped?: boolean };
    expect(json.deduped).toBe(true);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('returns 201 when instance starts', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(null);
    prismaMock.askableWmDefinition.findUnique.mockResolvedValue({
      tenantId: 't1',
      definitionKey: 'k',
      definitionVersion: 'v1',
      policySnapshotHash: '',
      workflowClass: 'TENANT',
      compiledGraphJson: compiledSequential,
    });

    const created = {
      id: 'new-inst',
      tenantId: 't1',
      definitionKey: 'k',
      definitionVersion: 'v1',
      correlationId: 'corr',
      status: 'RUNNING',
      currentStepId: 's1',
      userId: null,
    };

    prismaMock.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        askableWmInstance: {
          create: vi.fn().mockResolvedValue(created),
        },
        askableWmTransition: {
          create: vi.fn().mockResolvedValue({}),
        },
      }),
    );

    const res = await POST(
      postRequest({
        tenantId: 't1',
        definitionKey: 'k',
        definitionVersion: 'v1',
      }),
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { instance: { id: string }; deduped?: boolean; firstStepEnqueued?: unknown };
    expect(json.deduped).toBe(false);
    expect(json.instance.id).toBe('new-inst');
    expect(json.firstStepEnqueued).toEqual({ stepId: 's1', kind: 'sequential' });
    expect(redisMocks.tryPublishOrchestratorWake).toHaveBeenCalled();
    expect(dispatchMocks.tryPublishStepDispatch).toHaveBeenCalled();
  });
});
