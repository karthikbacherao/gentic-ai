import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const wmMocks = vi.hoisted(() => ({
  createWmRedisClient: vi.fn(),
  readWmDispatchStubGroupMessages: vi.fn(),
  ackWmDispatchMessages: vi.fn(),
  quit: vi.fn(),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  WM_DISPATCH_STUB_CONSUMER_GROUP: 'askable-wm-dispatch-stub',
  createWmRedisClient: wmMocks.createWmRedisClient,
  readWmDispatchStubGroupMessages: wmMocks.readWmDispatchStubGroupMessages,
  ackWmDispatchMessages: wmMocks.ackWmDispatchMessages,
}));

const envMocks = vi.hoisted(() => ({
  getWorkflowManagerRedisUrl: vi.fn(),
  isWorkflowManagerSequentialDispatchStubEnabled: vi.fn(),
  getWorkflowManagerDispatchConsumerName: vi.fn(() => 'wm-test-consumer'),
}));

vi.mock('@/lib/env', () => ({
  getWorkflowManagerRedisUrl: envMocks.getWorkflowManagerRedisUrl,
  isWorkflowManagerSequentialDispatchStubEnabled: envMocks.isWorkflowManagerSequentialDispatchStubEnabled,
  getWorkflowManagerDispatchConsumerName: envMocks.getWorkflowManagerDispatchConsumerName,
}));

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
}));

const applyMocks = vi.hoisted(() => ({
  applySequentialDispatchStub: vi.fn(),
}));

vi.mock('@/lib/wm-apply-dispatch-stub', () => ({
  applySequentialDispatchStub: applyMocks.applySequentialDispatchStub,
}));

import { POST } from './route';

function request(url = 'http://localhost/api/v1/internal/dispatch-consumer/tick') {
  return new NextRequest(url, { method: 'POST' });
}

describe('POST /api/v1/internal/dispatch-consumer/tick', () => {
  beforeEach(() => {
    wmMocks.createWmRedisClient.mockReset();
    wmMocks.readWmDispatchStubGroupMessages.mockReset();
    wmMocks.ackWmDispatchMessages.mockReset();
    wmMocks.quit.mockReset().mockResolvedValue(undefined);
    envMocks.getWorkflowManagerRedisUrl.mockReset();
    envMocks.isWorkflowManagerSequentialDispatchStubEnabled.mockReset();
    envMocks.getWorkflowManagerDispatchConsumerName.mockReset().mockReturnValue('wm-test-consumer');
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    applyMocks.applySequentialDispatchStub.mockReset();

    wmMocks.createWmRedisClient.mockReturnValue({ quit: wmMocks.quit });
    envMocks.isWorkflowManagerSequentialDispatchStubEnabled.mockReturnValue(true);
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue('redis://127.0.0.1:6379');
    wmMocks.readWmDispatchStubGroupMessages.mockResolvedValue({ streamKey: 'askable:wm:dispatch:v1', entries: [] });
  });

  it('returns 401 when assertCanMutate rejects', async () => {
    authMocks.assertCanMutate.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('returns 503 when stub flag is off', async () => {
    envMocks.isWorkflowManagerSequentialDispatchStubEnabled.mockReturnValue(false);
    const res = await POST(request());
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toMatch(/SEQUENTIAL_DISPATCH_STUB/);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('returns 503 when Redis URL missing', async () => {
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue(undefined);
    const res = await POST(request());
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toMatch(/REDIS_URL/);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('passes count and blockMs from query into read', async () => {
    const res = await POST(
      request(
        'http://localhost/api/v1/internal/dispatch-consumer/tick?count=5&blockMs=100',
      ),
    );
    expect(res.status).toBe(200);
    expect(wmMocks.readWmDispatchStubGroupMessages).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ consumerName: 'wm-test-consumer', count: 5, blockMs: 100 }),
    );
    expect(wmMocks.quit).toHaveBeenCalled();
  });

  it('acks invalid and applied entries and summarizes', async () => {
    wmMocks.readWmDispatchStubGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [
        { kind: 'invalid', id: '1-0' },
        {
          kind: 'ok',
          id: '2-0',
          payload: {
            tenantId: 't',
            instanceId: 'i',
            workflowInstanceId: 'i',
            definitionKey: 'k',
            definitionVersion: 'v',
            stepId: 's',
            stepOrder: 0,
            stepKind: 'sequential' as const,
            taskId: 'i:s',
            executorAgentId: 'gentic:wm:step-executor:v1',
            workflowClass: 'SYSTEM' as const,
            knowledgeSourceScope: { tenantId: 't' },
            policySnapshotRefs: ['wm:policy:empty:v1'],
          },
        },
      ],
    });
    applyMocks.applySequentialDispatchStub.mockResolvedValueOnce({ kind: 'applied', transitionSeq: 3 });

    const res = await POST(request());
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok?: boolean;
      summary?: { read: number; acked: number; applied: number; invalidPayload: number };
    };
    expect(body.ok).toBe(true);
    expect(body.summary?.read).toBe(2);
    expect(body.summary?.invalidPayload).toBe(1);
    expect(body.summary?.applied).toBe(1);
    expect(body.summary?.acked).toBe(2);
    expect(wmMocks.ackWmDispatchMessages).toHaveBeenCalledWith(
      expect.anything(),
      'askable:wm:dispatch:v1',
      'askable-wm-dispatch-stub',
      ['1-0', '2-0'],
    );
  });
});
