import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildWorkflowStepDispatchPayload, wmDispatchSequentialCompletionDedupeKey } from '@repo/lib/gentic/wm';

const mockFindFirst = vi.fn();
const mockAppend = vi.fn();
const mockAdvance = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askableWmInstance: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
    },
  },
}));

vi.mock('@/lib/wm-apply-completion', () => ({
  appendCompletionAndUpdateInstance: (...args: unknown[]) => mockAppend(...args),
}));

vi.mock('@/lib/wm-orchestrate', () => ({
  advanceAfterStepCompleted: (...args: unknown[]) => mockAdvance(...args),
}));

import { applySequentialDispatchCompletion } from './wm-complete-sequential-dispatch';

const buildInput = {
  tenantId: 'tenant-x',
  instanceId: 'inst-99',
  definitionKey: 'wf.test',
  definitionVersion: 'v1',
  policySnapshotHash: '',
  workflowClass: 'TENANT' as const,
  stepId: 'step_a',
  stepOrder: 0,
};

function runningInstance(stepId: string) {
  return {
    id: buildInput.instanceId,
    tenantId: buildInput.tenantId,
    status: 'RUNNING' as const,
    currentStepId: stepId,
  };
}

describe('applySequentialDispatchCompletion', () => {
  beforeEach(() => {
    mockFindFirst.mockReset();
    mockAppend.mockReset();
    mockAdvance.mockReset();
  });

  it('skips human_approval without touching prisma', async () => {
    const p = buildWorkflowStepDispatchPayload({
      ...buildInput,
      stepKind: 'human_approval',
    });
    const r = await applySequentialDispatchCompletion('1-0', p, 'stub');
    expect(r).toEqual({ kind: 'skip', reason: 'human_approval_requires_operator_or_hitl' });
    expect(mockFindFirst).not.toHaveBeenCalled();
  });

  it('skips parallelMap', async () => {
    const p = buildWorkflowStepDispatchPayload({
      ...buildInput,
      stepKind: 'parallelMap',
      parallelMap: { maxShards: 2, joinPolicy: 'all_succeeded' },
    });
    const r = await applySequentialDispatchCompletion('1-0', p, 'stub');
    expect(r).toEqual({ kind: 'skip', reason: 'parallel_map_requires_shard_completions' });
    expect(mockFindFirst).not.toHaveBeenCalled();
  });

  it('returns instance_missing when row absent', async () => {
    const p = buildWorkflowStepDispatchPayload({ ...buildInput, stepKind: 'sequential' });
    mockFindFirst.mockResolvedValue(null);
    const r = await applySequentialDispatchCompletion('9-0', p, 'stub');
    expect(r).toEqual({ kind: 'instance_missing' });
    expect(mockAppend).not.toHaveBeenCalled();
  });

  it('skips when instance not RUNNING', async () => {
    const p = buildWorkflowStepDispatchPayload({ ...buildInput, stepKind: 'sequential' });
    mockFindFirst.mockResolvedValue({
      ...runningInstance(p.stepId),
      status: 'COMPLETED',
    });
    const r = await applySequentialDispatchCompletion('1-0', p, 'stub');
    expect(r).toEqual({ kind: 'skip', reason: 'status_COMPLETED' });
    expect(mockAppend).not.toHaveBeenCalled();
  });

  it('skips on currentStepId mismatch', async () => {
    const p = buildWorkflowStepDispatchPayload({ ...buildInput, stepKind: 'sequential' });
    mockFindFirst.mockResolvedValue(runningInstance('other-step'));
    const r = await applySequentialDispatchCompletion('1-0', p, 'stub');
    expect(r).toEqual({ kind: 'skip', reason: 'current_step_mismatch' });
    expect(mockAppend).not.toHaveBeenCalled();
  });

  it('returns duplicate when append marks skippedDuplicate', async () => {
    const p = buildWorkflowStepDispatchPayload({ ...buildInput, stepKind: 'sequential' });
    mockFindFirst.mockResolvedValue(runningInstance(p.stepId));
    mockAppend.mockResolvedValue({
      skippedDuplicate: true,
      transitionSeq: -1,
      instance: {},
    });
    const r = await applySequentialDispatchCompletion('42-0', p, 'worker_internal');
    expect(r).toEqual({ kind: 'duplicate' });
    expect(mockAdvance).not.toHaveBeenCalled();
    expect(mockAppend).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: 'executor',
        completionDedupeKey: wmDispatchSequentialCompletionDedupeKey('42-0'),
        payloadJson: expect.objectContaining({ source: 'wm-dispatch-worker' }),
      }),
    );
  });

  it('appends, advances, returns applied with transitionSeq', async () => {
    const p = buildWorkflowStepDispatchPayload({
      ...buildInput,
      stepKind: 'sequential',
      correlationId: 'corr-1',
    });
    mockFindFirst.mockResolvedValue(runningInstance(p.stepId));
    mockAppend.mockResolvedValue({
      skippedDuplicate: false,
      transitionSeq: 7,
      instance: {},
    });
    mockAdvance.mockResolvedValue({ action: 'enqueued_next' as const });

    const r = await applySequentialDispatchCompletion('3-0', p, 'stub');
    expect(r).toEqual({ kind: 'applied', transitionSeq: 7 });

    expect(mockAppend).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: p.tenantId,
        instanceId: p.instanceId,
        type: 'STEP_COMPLETED',
        stepId: p.stepId,
        actorType: 'system',
        completionDedupeKey: wmDispatchSequentialCompletionDedupeKey('3-0'),
      }),
    );
    expect(mockAdvance).toHaveBeenCalledWith({
      tenantId: p.tenantId,
      instanceId: p.instanceId,
      completedStepId: p.stepId,
      correlationId: 'corr-1',
    });
  });
});
