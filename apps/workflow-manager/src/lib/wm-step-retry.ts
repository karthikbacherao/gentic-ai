import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  getWorkflowStepById,
  buildWorkflowStepDispatchPayload,
  wmDispatchExtrasFromCompiledStep,
  normalizeWmInstanceInputPayload,
  wmHitlDispatchFallbackTexts,
} from '@repo/lib/gentic/wm';
import {
  getWorkflowManagerMaxStepRetries,
  getWorkflowManagerRetryJitterMsMax,
} from '@/lib/env';
import { tryPublishOrchestratorWake } from '@/lib/wm-redis';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';

const TERMINAL = new Set(['COMPLETED', 'FAILED', 'INTERRUPTED']);

function randomBackoffMs(maxInclusive: number): number {
  if (maxInclusive <= 0) return 0;
  return Math.floor(Math.random() * (maxInclusive + 1));
}

export type StepRetryResult =
  | { action: 'skipped'; reason: string }
  | {
      action: 'scheduled';
      retryAttempt: number;
      suggestedBackoffMs: number;
      redisDispatch?: { published: boolean; streamId?: string; error?: string };
    }
  | { action: 'exhausted' };

/**
 * After a **failed** `STEP_COMPLETED` for the **current** sequential step, either schedule another
 * **`STEP_ENQUEUED`** (bounded by **`WORKFLOW_MANAGER_MAX_STEP_RETRIES`**) or mark the instance **FAILED**
 * when retries are exhausted. **`parallelMap`** steps are skipped (use shard / join failure paths).
 */
export async function maybeRetryStepAfterFailedCompletion(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
  correlationId?: string;
}): Promise<StepRetryResult> {
  const maxRetries = getWorkflowManagerMaxStepRetries();
  const jitterCap = getWorkflowManagerRetryJitterMsMax();

  const txOut = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM askable_wm_instances WHERE id = ${params.instanceId} FOR UPDATE`,
    );

    const inst = await tx.askableWmInstance.findFirst({
      where: { id: params.instanceId, tenantId: params.tenantId },
    });
    if (!inst) {
      return { kind: 'skipped' as const, reason: 'instance_not_found', redisPayload: null };
    }
    if (TERMINAL.has(inst.status)) {
      return { kind: 'skipped' as const, reason: 'terminal_status', redisPayload: null };
    }
    if (inst.status === 'PAUSED' || inst.status === 'AWAITING_HUMAN' || inst.status === 'COMPENSATING') {
      return { kind: 'skipped' as const, reason: 'non_running_status', redisPayload: null };
    }
    if (inst.currentStepId !== params.stepId) {
      return { kind: 'skipped' as const, reason: 'current_step_mismatch', redisPayload: null };
    }

    const def = await tx.askableWmDefinition.findUnique({
      where: {
        askable_wm_def_tenant_key_version: {
          tenantId: inst.tenantId,
          definitionKey: inst.definitionKey,
          definitionVersion: inst.definitionVersion,
        },
      },
    });
    if (!def?.compiledGraphJson) {
      return { kind: 'skipped' as const, reason: 'no_compiled_graph', redisPayload: null };
    }

    const step = getWorkflowStepById(def.compiledGraphJson, params.stepId);
    if (!step || step.kind === 'parallelMap' || step.kind === 'human_approval') {
      return { kind: 'skipped' as const, reason: 'not_sequential_step', redisPayload: null };
    }

    const existingFail = await tx.askableWmTransition.findFirst({
      where: {
        instanceId: inst.id,
        stepId: params.stepId,
        type: 'STEP_FAILED',
      },
    });
    if (existingFail) {
      return { kind: 'skipped' as const, reason: 'step_already_failed', redisPayload: null };
    }

    const countRows = await tx.$queryRaw<{ c: bigint }[]>(
      Prisma.sql`
        SELECT COUNT(*)::bigint AS c
        FROM askable_wm_transitions
        WHERE "instanceId" = ${params.instanceId}
          AND "stepId" = ${params.stepId}
          AND type = 'STEP_RETRY_SCHEDULED'
      `,
    );
    const retryCount = Number(countRows[0]?.c ?? 0);

    if (retryCount >= maxRetries) {
      const agg = await tx.askableWmTransition.aggregate({
        where: { instanceId: inst.id },
        _max: { seq: true },
      });
      const seq = (agg._max.seq ?? -1) + 1;
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq,
          type: 'STEP_FAILED',
          stepId: params.stepId,
          actorType: 'system',
          payloadJson: {
            correlationId: params.correlationId,
            source: 'retry_exhausted',
            maxRetries,
            priorRetryScheduled: retryCount,
          } as Prisma.InputJsonValue,
        },
      });
      await tx.askableWmInstance.update({
        where: { id: inst.id },
        data: { status: 'FAILED', currentStepId: null },
      });
      return { kind: 'exhausted' as const, redisPayload: null };
    }

    const suggestedBackoffMs = randomBackoffMs(jitterCap);
    const agg = await tx.askableWmTransition.aggregate({
      where: { instanceId: inst.id },
      _max: { seq: true },
    });
    let seq = (agg._max.seq ?? -1) + 1;

    const nextAttempt = retryCount + 1;
    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq,
        type: 'STEP_RETRY_SCHEDULED',
        stepId: params.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          retryAttempt: nextAttempt,
          maxRetries,
          suggestedBackoffMs,
          jitterCapMs: jitterCap,
        } as Prisma.InputJsonValue,
      },
    });
    seq += 1;

    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq,
        type: 'STEP_ENQUEUED',
        stepId: step.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          triggeredBy: 'STEP_RETRY',
          retryAttempt: nextAttempt,
          stepKind: step.kind,
          parallelMap: step.parallelMap ?? undefined,
          suggestedBackoffMs,
        } as Prisma.InputJsonValue,
      },
    });

    const instInput = normalizeWmInstanceInputPayload(inst.inputPayloadJson);
    const hitlFallbackTexts =
      step.kind === 'human_approval'
        ? wmHitlDispatchFallbackTexts({
            sourceMarkdown: def.sourceMarkdown,
            stepTitle: step.title,
            inputPayloadJson: instInput,
          })
        : [];
    const redisPayload = buildWorkflowStepDispatchPayload({
      tenantId: inst.tenantId,
      instanceId: inst.id,
      correlationId: params.correlationId,
      definitionKey: inst.definitionKey,
      definitionVersion: inst.definitionVersion,
      policySnapshotHash: def.policySnapshotHash,
      workflowClass: def.workflowClass,
      userId: inst.userId,
      stepId: step.stepId,
      stepOrder: step.order,
      stepKind: step.kind,
      parallelMap: step.parallelMap,
      taskId: `${inst.id}:${step.stepId}:retry${nextAttempt}`,
      ...wmDispatchExtrasFromCompiledStep(step, {
        fallbackTexts: hitlFallbackTexts.length ? hitlFallbackTexts : undefined,
      }),
      ...(instInput ? { inputPayloadJson: instInput } : {}),
    });

    return {
      kind: 'scheduled' as const,
      retryAttempt: nextAttempt,
      suggestedBackoffMs,
      redisPayload,
    };
  });

  if (txOut.kind === 'skipped') {
    return { action: 'skipped', reason: txOut.reason };
  }
  if (txOut.kind === 'exhausted') {
    return { action: 'exhausted' };
  }

  let redisDispatch: { published: boolean; streamId?: string; error?: string } | undefined;
  if (txOut.redisPayload) {
    redisDispatch = await tryPublishStepDispatch(txOut.redisPayload);
  }
  await tryPublishOrchestratorWake({
    tenantId: params.tenantId,
    instanceId: params.instanceId,
    correlationId: params.correlationId ?? '',
  });

  return {
    action: 'scheduled',
    retryAttempt: txOut.retryAttempt,
    suggestedBackoffMs: txOut.suggestedBackoffMs,
    redisDispatch,
  };
}
