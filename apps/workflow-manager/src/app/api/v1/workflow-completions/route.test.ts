import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertWorkflowCompletionAuthorized: vi.fn(() => null as NextResponse | null),
  assertMutatingTenantIdAllowed: vi.fn(() => null as NextResponse | null),
  isWorkflowManagerBearerAuthorized: vi.fn(() => true),
}));

const backpressureMocks = vi.hoisted(() => ({
  assertCompletionStreamBackpressureOk: vi.fn(async () => null as NextResponse | null),
}));

vi.mock('@/lib/wm-completion-backpressure', () => ({
  assertCompletionStreamBackpressureOk: backpressureMocks.assertCompletionStreamBackpressureOk,
}));

vi.mock('@/lib/api-auth', () => ({
  assertWorkflowCompletionAuthorized: authMocks.assertWorkflowCompletionAuthorized,
  assertMutatingTenantIdAllowed: authMocks.assertMutatingTenantIdAllowed,
  isWorkflowManagerBearerAuthorized: authMocks.isWorkflowManagerBearerAuthorized,
}));

const envMocks = vi.hoisted(() => ({
  getWorkflowManagerRedisUrl: vi.fn(() => undefined as string | undefined),
  isWorkflowManagerApiAuthConfigured: vi.fn(() => false),
}));

vi.mock('@/lib/env', () => ({
  getWorkflowManagerRedisUrl: envMocks.getWorkflowManagerRedisUrl,
  isWorkflowManagerApiAuthConfigured: envMocks.isWorkflowManagerApiAuthConfigured,
}));

const prismaMock = vi.hoisted(() => ({
  askableWmInstance: {
    findFirst: vi.fn(),
  },
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

const applyMocks = vi.hoisted(() => ({
  appendCompletionAndUpdateInstance: vi.fn(),
}));

vi.mock('@/lib/wm-apply-completion', () => ({
  appendCompletionAndUpdateInstance: applyMocks.appendCompletionAndUpdateInstance,
}));

vi.mock('@/lib/wm-hitl-notify', () => ({
  notifyHitlIfAwaitingFromAdvance: vi.fn(),
}));

vi.mock('@/lib/wm-orchestrate', () => ({
  advanceAfterStepCompleted: vi.fn().mockResolvedValue({ action: 'skipped', reason: 'test' }),
}));

vi.mock('@/lib/wm-parallel-join', () => ({
  maybeSatisfyParallelMapJoinAfterShard: vi.fn(),
}));

vi.mock('@/lib/wm-step-failure', () => ({
  finalizeStepFailureAfterAppend: vi.fn(),
}));

vi.mock('@/lib/wm-step-retry', () => ({
  maybeRetryStepAfterFailedCompletion: vi.fn(),
}));

vi.mock('@/lib/wm-hitl', () => ({
  finalizeHitlResolutionAfterAppend: vi.fn(),
}));

vi.mock('@/lib/wm-hitl-verify', () => ({
  verifyHitlResumeTokenForStep: vi.fn().mockResolvedValue('match'),
}));

import { resetWmHttpMetricsForTests } from '@/lib/wm-metrics';
import { notifyHitlIfAwaitingFromAdvance } from '@/lib/wm-hitl-notify';
import { maybeRetryStepAfterFailedCompletion } from '@/lib/wm-step-retry';
import { maybeSatisfyParallelMapJoinAfterShard } from '@/lib/wm-parallel-join';
import { POST } from './route';

function postJson(body: unknown) {
  return new NextRequest('http://localhost/api/v1/workflow-completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/v1/workflow-completions', () => {
  const mockInstance = {
    id: 'i1',
    tenantId: 't1',
    status: 'RUNNING',
    currentStepId: 's1',
    definitionKey: 'k',
    definitionVersion: 'v1',
  };

  beforeEach(() => {
    resetWmHttpMetricsForTests();
    authMocks.assertWorkflowCompletionAuthorized.mockReset().mockReturnValue(null);
    authMocks.assertMutatingTenantIdAllowed.mockReset().mockReturnValue(null);
    authMocks.isWorkflowManagerBearerAuthorized.mockReset().mockReturnValue(true);
    envMocks.getWorkflowManagerRedisUrl.mockReset().mockReturnValue(undefined);
    envMocks.isWorkflowManagerApiAuthConfigured.mockReset().mockReturnValue(false);
    backpressureMocks.assertCompletionStreamBackpressureOk.mockReset().mockResolvedValue(null);
    prismaMock.askableWmInstance.findFirst.mockReset();
    applyMocks.appendCompletionAndUpdateInstance.mockReset();
    vi.mocked(notifyHitlIfAwaitingFromAdvance).mockReset();
    vi.mocked(maybeRetryStepAfterFailedCompletion).mockReset();
    vi.mocked(maybeSatisfyParallelMapJoinAfterShard).mockReset();
  });

  it('returns 400 on invalid body', async () => {
    const res = await POST(postJson({ tenantId: 't1' }));
    expect(res.status).toBe(400);
  });

  it('returns 404 when instance not found', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(null);
    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'missing',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        advanceOrchestrator: false,
      }),
    );
    expect(res.status).toBe(404);
  });

  it('returns 200 with append result when instance exists', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(mockInstance);
    applyMocks.appendCompletionAndUpdateInstance.mockResolvedValue({
      transitionSeq: 3,
      instance: mockInstance,
      skippedDuplicate: false,
    });

    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'i1',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        advanceOrchestrator: false,
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      transitionSeq: number;
      skippedDuplicate: boolean;
    };
    expect(json.ok).toBe(true);
    expect(json.transitionSeq).toBe(3);
    expect(json.skippedDuplicate).toBe(false);
    expect(prismaMock.askableWmInstance.findFirst).toHaveBeenCalled();
    expect(applyMocks.appendCompletionAndUpdateInstance).toHaveBeenCalled();
  });

  it('returns 403 when tenant allowlist rejects completion', async () => {
    authMocks.assertMutatingTenantIdAllowed.mockReturnValue(
      NextResponse.json({ error: 'tenant_not_allowed' }, { status: 403 }),
    );
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(mockInstance);
    const res = await POST(
      postJson({
        tenantId: 'wrong',
        instanceId: 'i1',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        advanceOrchestrator: false,
      }),
    );
    expect(res.status).toBe(403);
    expect(applyMocks.appendCompletionAndUpdateInstance).not.toHaveBeenCalled();
  });

  it('returns 429 when completion stream backpressure rejects', async () => {
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue('redis://127.0.0.1:6379');
    backpressureMocks.assertCompletionStreamBackpressureOk.mockResolvedValue(
      NextResponse.json({ error: 'completion_stream_backpressure' }, { status: 429 }),
    );
    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'i1',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        advanceOrchestrator: false,
      }),
    );
    expect(res.status).toBe(429);
    expect(backpressureMocks.assertCompletionStreamBackpressureOk).toHaveBeenCalledWith(
      'redis://127.0.0.1:6379',
      expect.any(String),
    );
    expect(prismaMock.askableWmInstance.findFirst).not.toHaveBeenCalled();
    expect(applyMocks.appendCompletionAndUpdateInstance).not.toHaveBeenCalled();
  });

  it('skips backpressure when publishToRedis is false', async () => {
    envMocks.getWorkflowManagerRedisUrl.mockReturnValue('redis://127.0.0.1:6379');
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(mockInstance);
    applyMocks.appendCompletionAndUpdateInstance.mockResolvedValue({
      transitionSeq: 1,
      instance: mockInstance,
      skippedDuplicate: false,
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'i1',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        advanceOrchestrator: false,
        publishToRedis: false,
      }),
    );
    expect(res.status).toBe(200);
    expect(backpressureMocks.assertCompletionStreamBackpressureOk).not.toHaveBeenCalled();
    expect(applyMocks.appendCompletionAndUpdateInstance).toHaveBeenCalled();
  });

  it('calls maybeRetryStepAfterFailedCompletion when STEP_COMPLETED executionStatus is failed', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(mockInstance);
    applyMocks.appendCompletionAndUpdateInstance.mockResolvedValue({
      transitionSeq: 4,
      instance: mockInstance,
      skippedDuplicate: false,
    });
    vi.mocked(maybeRetryStepAfterFailedCompletion).mockResolvedValue({
      action: 'scheduled',
      retryAttempt: 1,
      suggestedBackoffMs: 50,
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'i1',
        type: 'STEP_COMPLETED',
        stepId: 's1',
        executionStatus: 'failed',
      }),
    );
    expect(res.status).toBe(200);
    expect(maybeRetryStepAfterFailedCompletion).toHaveBeenCalledWith({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
      correlationId: expect.any(String),
    });
    const json = (await res.json()) as { stepRetry: { action: string } };
    expect(json.stepRetry.action).toBe('scheduled');
  });

  it('calls maybeSatisfyParallelMapJoinAfterShard for STEP_SHARD_COMPLETED', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(mockInstance);
    applyMocks.appendCompletionAndUpdateInstance.mockResolvedValue({
      transitionSeq: 2,
      instance: mockInstance,
      skippedDuplicate: false,
    });
    vi.mocked(maybeSatisfyParallelMapJoinAfterShard).mockResolvedValue({
      action: 'join_pending',
      distinctSuccessShards: 3,
      requiredShards: 10,
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        instanceId: 'i1',
        type: 'STEP_SHARD_COMPLETED',
        stepId: 'pm1',
        shardId: 'shard-a',
      }),
    );
    expect(res.status).toBe(200);
    expect(maybeSatisfyParallelMapJoinAfterShard).toHaveBeenCalledWith({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 'pm1',
      correlationId: expect.any(String),
    });
    const json = (await res.json()) as { parallelMapJoin: { action: string } };
    expect(json.parallelMapJoin.action).toBe('join_pending');
  });
});
