import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const wmMocks = vi.hoisted(() => ({
  createWmRedisClient: vi.fn(),
  readWmCompletionGroupMessages: vi.fn(),
  ackWmCompletionMessages: vi.fn(),
  quit: vi.fn(),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  WM_COMPLETION_CONSUMER_GROUP: 'askable-wm-completion',
  createWmRedisClient: wmMocks.createWmRedisClient,
  readWmCompletionGroupMessages: wmMocks.readWmCompletionGroupMessages,
  ackWmCompletionMessages: wmMocks.ackWmCompletionMessages,
}));

const envMocks = vi.hoisted(() => ({
  getWorkflowManagerRedisUrl: vi.fn(),
  getWorkflowManagerConsumerName: vi.fn(() => 'wm-completion-test'),
}));

vi.mock('@/lib/env', () => ({
  getWorkflowManagerRedisUrl: envMocks.getWorkflowManagerRedisUrl,
  getWorkflowManagerConsumerName: envMocks.getWorkflowManagerConsumerName,
}));

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
}));

const applyMocks = vi.hoisted(() => ({
  applyRedisStreamCompletionEnvelope: vi.fn(),
}));

vi.mock('@/lib/wm-apply-completion', () => ({
  applyRedisStreamCompletionEnvelope: applyMocks.applyRedisStreamCompletionEnvelope,
}));

import { POST } from './route';

function request(url = 'http://localhost/api/v1/internal/completion-consumer/tick') {
  return new NextRequest(url, { method: 'POST' });
}

describe('POST /api/v1/internal/completion-consumer/tick', () => {
  beforeEach(() => {
    wmMocks.createWmRedisClient.mockReset();
    wmMocks.readWmCompletionGroupMessages.mockReset();
    wmMocks.ackWmCompletionMessages.mockReset();
    wmMocks.quit.mockReset().mockResolvedValue(undefined);
    envMocks.getWorkflowManagerRedisUrl.mockReset();
    envMocks.getWorkflowManagerConsumerName.mockReset().mockReturnValue('wm-completion-test');
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    applyMocks.applyRedisStreamCompletionEnvelope.mockReset();

    wmMocks.createWmRedisClient.mockReturnValue({ quit: wmMocks.quit });
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue('redis://127.0.0.1:6379');
    wmMocks.readWmCompletionGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:completion:v1',
      entries: [],
    });
  });

  it('returns 401 when assertCanMutate rejects', async () => {
    authMocks.assertCanMutate.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('returns 503 when Redis URL is not configured', async () => {
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue(undefined);
    const res = await POST(request());
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toMatch(/WORKFLOW_MANAGER_REDIS_URL/);
    expect(wmMocks.createWmRedisClient).not.toHaveBeenCalled();
  });

  it('passes capped count and blockMs from query into read', async () => {
    const res = await POST(
      request(
        'http://localhost/api/v1/internal/completion-consumer/tick?count=999&blockMs=999999',
      ),
    );
    expect(res.status).toBe(200);
    expect(wmMocks.readWmCompletionGroupMessages).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ consumerName: 'wm-completion-test', count: 100, blockMs: 30000 }),
    );
    expect(wmMocks.quit).toHaveBeenCalled();
  });

  it('acks applied, duplicate, and skip results and summarizes', async () => {
    wmMocks.readWmCompletionGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:completion:v1',
      entries: [
        { id: '1-0', envelope: { schemaVersion: 1, type: 'ORCHESTRATOR_WAKE', tenantId: 't', instanceId: 'i' } },
        { id: '2-0', envelope: { schemaVersion: 1, type: 'STEP_COMPLETED', tenantId: 't', instanceId: 'i2' } },
        { id: '3-0', envelope: { schemaVersion: 1, type: 'STEP_COMPLETED', tenantId: 't', instanceId: 'i3' } },
        { id: '4-0', envelope: { schemaVersion: 1, type: 'STEP_COMPLETED', tenantId: 't', instanceId: 'i4' } },
      ],
    });
    applyMocks.applyRedisStreamCompletionEnvelope
      .mockResolvedValueOnce({ kind: 'skip', reason: 'orchestrator_wake' })
      .mockResolvedValueOnce({ kind: 'applied', transitionSeq: 1 })
      .mockResolvedValueOnce({ kind: 'duplicate' })
      .mockResolvedValueOnce({ kind: 'instance_missing' });

    const res = await POST(request());
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok?: boolean;
      summary?: {
        read: number;
        acked: number;
        applied: number;
        duplicate: number;
        skipped: number;
        pendingNoAck: number;
        instanceMissing: number;
      };
    };
    expect(body.ok).toBe(true);
    expect(body.summary?.read).toBe(4);
    expect(body.summary?.skipped).toBe(1);
    expect(body.summary?.applied).toBe(1);
    expect(body.summary?.duplicate).toBe(1);
    expect(body.summary?.instanceMissing).toBe(1);
    expect(body.summary?.pendingNoAck).toBe(1);
    expect(body.summary?.acked).toBe(3);
    expect(wmMocks.ackWmCompletionMessages).toHaveBeenCalledWith(
      expect.anything(),
      'askable:wm:completion:v1',
      'askable-wm-completion',
      ['1-0', '2-0', '3-0'],
    );
    expect(wmMocks.quit).toHaveBeenCalled();
  });

  it('returns 500 when read throws and still closes Redis', async () => {
    wmMocks.readWmCompletionGroupMessages.mockRejectedValue(new Error('redis_down'));
    const res = await POST(request());
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe('redis_down');
    expect(wmMocks.quit).toHaveBeenCalled();
  });
});
