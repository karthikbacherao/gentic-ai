import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertWorkflowCompletionAuthorized: vi.fn(() => null as NextResponse | null),
  isWorkflowManagerBearerAuthorized: vi.fn(() => true),
}));

vi.mock('@/lib/api-auth', () => ({
  assertWorkflowCompletionAuthorized: authMocks.assertWorkflowCompletionAuthorized,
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
    authMocks.isWorkflowManagerBearerAuthorized.mockReset().mockReturnValue(true);
    envMocks.getWorkflowManagerRedisUrl.mockReset().mockReturnValue(undefined);
    envMocks.isWorkflowManagerApiAuthConfigured.mockReset().mockReturnValue(false);
    prismaMock.askableWmInstance.findFirst.mockReset();
    applyMocks.appendCompletionAndUpdateInstance.mockReset();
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
});
