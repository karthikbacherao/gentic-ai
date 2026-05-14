import { beforeEach, describe, expect, it, vi } from 'vitest';

const dispatchMocks = vi.hoisted(() => ({
  tryPublishStepDispatch: vi.fn().mockResolvedValue({ published: false }),
}));

vi.mock('@/lib/wm-dispatch', () => ({
  tryPublishStepDispatch: dispatchMocks.tryPublishStepDispatch,
}));

const prismaMock = vi.hoisted(() => ({
  $transaction: vi.fn(),
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { maybeSatisfyParallelMapJoinAfterShard } from '@/lib/wm-parallel-join';

const pmGraph = {
  schemaVersion: 1 as const,
  compilerVersion: 'unit',
  inputFormat: 'text' as const,
  steps: [
    {
      stepId: 'pm1',
      order: 0,
      kind: 'parallelMap' as const,
      parallelMap: { maxShards: 2, joinPolicy: 'all_succeeded' as const },
    },
  ],
};

const seqGraph = {
  schemaVersion: 1 as const,
  compilerVersion: 'unit',
  inputFormat: 'text' as const,
  steps: [{ stepId: 's1', order: 0, kind: 'sequential' as const }],
};

function baseInstance() {
  return {
    id: 'i1',
    tenantId: 't1',
    status: 'RUNNING' as const,
    currentStepId: 'pm1',
    definitionKey: 'k',
    definitionVersion: 'v1',
    userId: null as string | null,
  };
}

type JoinScenario = 'join_pending' | 'join_done' | 'map_failed' | 'not_pm';

function buildJoinTx(scenario: JoinScenario) {
  const graph = scenario === 'not_pm' ? seqGraph : pmGraph;
  const currentStepId = scenario === 'not_pm' ? 's1' : 'pm1';
  const inst = { ...baseInstance(), currentStepId };

  const joinDoneRow = scenario === 'join_done' ? { id: 'j1' } : null;
  const stepFailedRow = null;

  let rawCall = 0;
  const $queryRaw = vi.fn().mockImplementation(async () => {
    rawCall += 1;
    if (rawCall === 1) return [];
    if (scenario === 'map_failed' && rawCall === 2) return [{ id: 'bad-shard' }];
    if (scenario === 'join_pending' && rawCall === 3) return [{ c: 1n }];
    if (rawCall === 3) return [{ c: 2n }];
    if (rawCall === 2) return [];
    return [];
  });

  return {
    $queryRaw,
    askableWmInstance: {
      findFirst: vi.fn().mockResolvedValue(inst),
      update: vi.fn().mockResolvedValue(inst),
    },
    askableWmDefinition: {
      findUnique: vi.fn().mockResolvedValue({
        compiledGraphJson: graph,
        policySnapshotHash: '',
        workflowClass: 'TENANT' as const,
      }),
    },
    askableWmTransition: {
      findFirst: vi.fn().mockImplementation(async (args: { where: { type?: string } }) => {
        if (args.where.type === 'JOIN_SATISFIED') return joinDoneRow;
        if (args.where.type === 'STEP_FAILED') return stepFailedRow;
        return null;
      }),
      aggregate: vi.fn().mockResolvedValue({ _max: { seq: 0 } }),
      create: vi.fn().mockResolvedValue({ id: 't1' }),
    },
  };
}

describe('maybeSatisfyParallelMapJoinAfterShard (W9)', () => {
  beforeEach(() => {
    prismaMock.$transaction.mockReset();
    dispatchMocks.tryPublishStepDispatch.mockReset().mockResolvedValue({ published: false });
  });

  it('returns join_pending when distinct successes are below maxShards', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildJoinTx>) => Promise<unknown>) =>
      fn(buildJoinTx('join_pending')),
    );
    const r = await maybeSatisfyParallelMapJoinAfterShard({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 'pm1',
      correlationId: 'c1',
    });
    expect(r).toEqual({
      action: 'join_pending',
      distinctSuccessShards: 1,
      requiredShards: 2,
    });
    expect(dispatchMocks.tryPublishStepDispatch).not.toHaveBeenCalled();
  });

  it('returns skipped when JOIN_SATISFIED already exists', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildJoinTx>) => Promise<unknown>) =>
      fn(buildJoinTx('join_done')),
    );
    const r = await maybeSatisfyParallelMapJoinAfterShard({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 'pm1',
    });
    expect(r).toMatchObject({ action: 'skipped', reason: 'join_already_recorded' });
  });

  it('returns skipped when step is not parallelMap', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildJoinTx>) => Promise<unknown>) =>
      fn(buildJoinTx('not_pm')),
    );
    const r = await maybeSatisfyParallelMapJoinAfterShard({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 's1',
    });
    expect(r).toMatchObject({ action: 'skipped', reason: 'not_parallel_map_step' });
  });

  it('returns map_failed when a failed shard row exists', async () => {
    prismaMock.$transaction.mockImplementation(async (fn: (tx: ReturnType<typeof buildJoinTx>) => Promise<unknown>) =>
      fn(buildJoinTx('map_failed')),
    );
    const r = await maybeSatisfyParallelMapJoinAfterShard({
      tenantId: 't1',
      instanceId: 'i1',
      stepId: 'pm1',
    });
    expect(r).toMatchObject({ action: 'map_failed', reason: 'shard_failed' });
  });
});
