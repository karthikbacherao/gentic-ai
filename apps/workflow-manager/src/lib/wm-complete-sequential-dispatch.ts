import prisma from '@repo/database';
import type { WorkflowDispatchPayload } from '@repo/lib/gentic/wm';
import { wmDispatchSequentialCompletionDedupeKey } from '@repo/lib/gentic/wm';
import { appendCompletionAndUpdateInstance } from '@/lib/wm-apply-completion';
import { advanceAfterStepCompleted } from '@/lib/wm-orchestrate';

export type DispatchSequentialApplyResult =
  | { kind: 'skip'; reason: string }
  | { kind: 'duplicate' }
  | { kind: 'applied'; transitionSeq: number }
  | { kind: 'instance_missing' };

export type DispatchSequentialCompletionMode = 'stub' | 'worker_internal';

/**
 * Turn a **sequential** dispatch envelope into **`STEP_COMPLETED`** + **`advanceAfterStepCompleted`**.
 * Skips **`human_approval`** and **`parallelMap`** (caller should ack without durable completion).
 */
export async function applySequentialDispatchCompletion(
  redisEntryId: string,
  payload: WorkflowDispatchPayload,
  mode: DispatchSequentialCompletionMode,
): Promise<DispatchSequentialApplyResult> {
  if (payload.stepKind === 'human_approval') {
    return { kind: 'skip', reason: 'human_approval_requires_operator_or_hitl' };
  }
  if (payload.stepKind === 'parallelMap') {
    return { kind: 'skip', reason: 'parallel_map_requires_shard_completions' };
  }

  const inst = await prisma.askableWmInstance.findFirst({
    where: { id: payload.instanceId, tenantId: payload.tenantId },
  });
  if (!inst) {
    return { kind: 'instance_missing' };
  }
  if (inst.status !== 'RUNNING') {
    return { kind: 'skip', reason: `status_${inst.status}` };
  }
  if (inst.currentStepId !== payload.stepId) {
    return { kind: 'skip', reason: 'current_step_mismatch' };
  }

  const completionDedupeKey = wmDispatchSequentialCompletionDedupeKey(redisEntryId);
  const source = mode === 'stub' ? 'wm-dispatch-stub' : 'wm-dispatch-worker';
  const actorType = mode === 'stub' ? ('system' as const) : ('executor' as const);

  const mergedPayload = {
    executionStatus: 'succeeded' as const,
    correlationId: payload.correlationId,
    source,
    taskId: payload.taskId,
    completionDedupeKey,
  };

  try {
    const r = await appendCompletionAndUpdateInstance({
      tenantId: payload.tenantId,
      instanceId: payload.instanceId,
      type: 'STEP_COMPLETED',
      stepId: payload.stepId,
      actorType,
      payloadJson: mergedPayload,
      completionDedupeKey,
    });

    if (r.skippedDuplicate) {
      return { kind: 'duplicate' };
    }

    await advanceAfterStepCompleted({
      tenantId: payload.tenantId,
      instanceId: payload.instanceId,
      completedStepId: payload.stepId,
      correlationId: payload.correlationId,
    });

    return { kind: 'applied', transitionSeq: r.transitionSeq };
  } catch (e) {
    if (e instanceof Error && e.message === 'INSTANCE_NOT_FOUND') {
      return { kind: 'instance_missing' };
    }
    throw e;
  }
}
