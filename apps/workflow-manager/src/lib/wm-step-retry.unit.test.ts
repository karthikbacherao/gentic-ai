import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const dispatchMocks = vi.hoisted(() => ({
  tryPublishStepDispatch: vi.fn().mockResolvedValue({ published: true, streamId: 's1' }),
}));

const redisMocks = vi.hoisted(() => ({
  tryPublishOrchestratorWake: vi.fn().mockResolvedValue({ published: false }),
}));

vi.mock('@/lib/wm-dispatch', () => ({
  tryPublishStepDispatch: dispatchMocks.tryPublishStepDispatch,
}));

vi.mock('@/lib/wm-redis', () => ({
  tryPublishOrchestratorWake: redisMocks.tryPublishOrchestratorWake,
}));

const prismaMock = vi.hoisted(() => ({
  $transaction: vi.fn(),
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { maybeRetryStepAfterFailedCompletion } from '@/lib/wm-step-retry';

const sequentialGraph = {
  schemaVersion: 1 as const,
  compilerVersion: 'unit',
  inputFormat: 'text' as const,
  steps: [{ stepId: 's1', order: 0, kind: 'sequential' as const }],
};

const parallelMapGraph = {
  schemaVersion: 1 as const,
  compilerVersion: 'unit',
  inputFormat: 'text' as const,
  steps: [
    {
      stepId: 'pm',
      order: 0,
      kind: 'parallelMap' as const,
      parallelMap: { maxShards: 2, joinPolicy: 'all_succeeded' as const },
    },
  ],
};

function baseInstance(overrides?: Partial<{ currentStepId: string }>) {
  return {
    id: 'i1',
    tenantId: 't1',
    status: 'RUNNING' as const,
    currentStepId: overrides?.currentStepId ?? 's1',
    definitionKey: 'k',
    definitionVersion: 'v1',
    userId: null as string | null,
  };
}

function buildTx(opts: {
  graph: typeof sequentialGraph | typeof parallelMapGraph;
  retryCount: bigint;
}) {
  return {
    $queryRaw: vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ c: opts.retryCount }]),
    askableWmInstance: {
      findFirst: vi.fn().mockResolvedValue(baseInstance({ currentStepId: opts.graph.steps[0]!.stepId })),
      update: vi.fn().mockImplementation((args: { data: { status?: string } }) =>
        Promise.resolve({ ...baseInstance(), ...args.data }),
      ),
    },
    askableWmDefinition: {
      findUnique: vi.fn().mockResolvedValue({
        compiledGraphJson: opts.graph,
        policySnapshotHash: '',
        workflowClass: 'TENANT' as const,
      }),
    },
    askableWmTransition: {
      findFirst: vi.fn().mockResolvedValue(null),
      aggregate: vi.fn().mockResolvedValue({ _max: { seq: 10 } }),
      create: vi.fn().mockResolvedValue({ id: 'tr-new' }),
    },
  };
}

describe('maybeRetryStepAfterFailedCompletion (W8)', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    prismaMock.$transaction.mockReset();
    dispatchMocks.tryPublishStepDispatch.mockReset().mockResolvedValue({ published: true, streamId: 's1' });
    redisMocks.tryPublishOrchestratorWake.mockReset().mockResolvedValue({ published: false });
    process.env.WORKFLOW_MANAGER_MAX_STEP_RETRIES = '3';
    process.env.WORKFLOW_MANAGER_RETRY_JITTER_MS_MAX = '100';
  });

  afterEach(() => {
    process.env = { ...prevEnv };
  });

  it('skips when current step is parallelMap', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildTx>) => Promise<unknown>) =>
      fn(buildTx({ graph: parallelMapGraph, retryCount: 0n })),
    );
    const r = await maybeRetryStepAfterFailedCompletion({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 'pm',
      correlationId: 'c1',
    });
    expect(r.action).toBe('skipped');
    expect(r).toMatchObject({ reason: 'not_sequential_step' });
    expect(dispatchMocks.tryPublishStepDispatch).not.toHaveBeenCalled();
  });

  it('schedules retry when under max retries', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildTx>) => Promise<unknown>) =>
      fn(buildTx({ graph: sequentialGraph, retryCount: 1n })),
    );
    const r = await maybeRetryStepAfterFailedCompletion({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
      correlationId: 'c1',
    });
    expect(r.action).toBe('scheduled');
    if (r.action === 'scheduled') {
      expect(r.retryAttempt).toBe(2);
      expect(r.suggestedBackoffMs).toBeGreaterThanOrEqual(0);
      expect(r.suggestedBackoffMs).toBeLessThanOrEqual(100);
    }
    expect(dispatchMocks.tryPublishStepDispatch).toHaveBeenCalledTimes(1);
    expect(redisMocks.tryPublishOrchestratorWake).toHaveBeenCalled();
  });

  it('exhausts when retry count reaches max retries', async () => {
    process.env.WORKFLOW_MANAGER_MAX_STEP_RETRIES = '2';
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildTx>) => Promise<unknown>) =>
      fn(buildTx({ graph: sequentialGraph, retryCount: 2n })),
    );
    const r = await maybeRetryStepAfterFailedCompletion({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
    });
    expect(r.action).toBe('exhausted');
    expect(dispatchMocks.tryPublishStepDispatch).not.toHaveBeenCalled();
  });

  it('with max retries 0, fails on first scheduling window (no retry row yet)', async () => {
    process.env.WORKFLOW_MANAGER_MAX_STEP_RETRIES = '0';
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildTx>) => Promise<unknown>) =>
      fn(buildTx({ graph: sequentialGraph, retryCount: 0n })),
    );
    const r = await maybeRetryStepAfterFailedCompletion({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
    });
    expect(r.action).toBe('exhausted');
  });
});
