import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const wmMocks = vi.hoisted(() => ({
  createWmRedisClient: vi.fn(),
  readWmDispatchWorkerGroupMessages: vi.fn(),
  ackWmDispatchMessages: vi.fn(),
  quit: vi.fn(),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  WM_DISPATCH_WORKER_CONSUMER_GROUP: 'askable-wm-dispatch-workers',
  createWmRedisClient: wmMocks.createWmRedisClient,
  readWmDispatchWorkerGroupMessages: wmMocks.readWmDispatchWorkerGroupMessages,
  ackWmDispatchMessages: wmMocks.ackWmDispatchMessages,
}));

const envMocks = vi.hoisted(() => ({
  getWorkflowManagerRedisUrl: vi.fn(),
  isWorkflowManagerDispatchWorkerTickEnabled: vi.fn(),
  getWorkflowManagerDispatchWorkerConsumerName: vi.fn(() => 'wm-worker-test'),
}));

vi.mock('@/lib/env', () => ({
  getWorkflowManagerRedisUrl: envMocks.getWorkflowManagerRedisUrl,
  isWorkflowManagerDispatchWorkerTickEnabled: envMocks.isWorkflowManagerDispatchWorkerTickEnabled,
  getWorkflowManagerDispatchWorkerConsumerName: envMocks.getWorkflowManagerDispatchWorkerConsumerName,
}));

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
}));

const applyMocks = vi.hoisted(() => ({
  applySequentialDispatchCompletion: vi.fn(),
}));

vi.mock('@/lib/wm-complete-sequential-dispatch', () => ({
  applySequentialDispatchCompletion: applyMocks.applySequentialDispatchCompletion,
}));

import { POST } from './route';

function request(url = 'http://localhost/api/v1/internal/dispatch-worker/tick') {
  return new NextRequest(url, { method: 'POST' });
}

const minimalSequentialPayload = {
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
};

describe('POST /api/v1/internal/dispatch-worker/tick', () => {
  beforeEach(() => {
    wmMocks.createWmRedisClient.mockReset();
    wmMocks.readWmDispatchWorkerGroupMessages.mockReset();
    wmMocks.ackWmDispatchMessages.mockReset();
    wmMocks.quit.mockReset().mockResolvedValue(undefined);
    envMocks.getWorkflowManagerRedisUrl.mockReset();
    envMocks.isWorkflowManagerDispatchWorkerTickEnabled.mockReset();
    envMocks.getWorkflowManagerDispatchWorkerConsumerName.mockReset().mockReturnValue('wm-worker-test');
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    applyMocks.applySequentialDispatchCompletion.mockReset();

    wmMocks.createWmRedisClient.mockReturnValue({ quit: wmMocks.quit });
    envMocks.isWorkflowManagerDispatchWorkerTickEnabled.mockReturnValue(true);
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue('redis://127.0.0.1:6379');
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [],
    });
  });

  it('returns 503 when worker tick flag is off', async () => {
    envMocks.isWorkflowManagerDispatchWorkerTickEnabled.mockReturnValue(false);
    const res = await POST(request());
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toMatch(/DISPATCH_WORKER_TICK/);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('returns 503 when Redis URL missing', async () => {
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue(undefined);
    const res = await POST(request());
    expect(res.status).toBe(503);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('calls applySequentialDispatchCompletion with worker_internal', async () => {
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [{ kind: 'ok', id: '7-0', payload: minimalSequentialPayload }],
    });
    applyMocks.applySequentialDispatchCompletion.mockResolvedValue({ kind: 'duplicate' });

    const res = await POST(request());
    expect(res.status).toBe(200);
    expect(applyMocks.applySequentialDispatchCompletion).toHaveBeenCalledWith(
      '7-0',
      minimalSequentialPayload,
      'worker_internal',
    );
    expect(wmMocks.ackWmDispatchMessages).toHaveBeenCalledWith(
      expect.anything(),
      'askable:wm:dispatch:v1',
      'askable-wm-dispatch-workers',
      ['7-0'],
    );
    expect(wmMocks.quit).toHaveBeenCalled();
  });
});
