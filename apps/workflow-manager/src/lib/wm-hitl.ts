import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import { getWorkflowStepById } from '@repo/lib/gentic/wm';
import {
  runAdvanceAfterStepCompletedInTx,
  type AdvanceAfterStepCompletedResult,
} from '@/lib/wm-orchestrate';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';

export type HitlResolveResult =
  | { action: 'skipped'; reason: string }
  | { action: 'rejected' }
  | {
      action: 'approved';
      advance: AdvanceAfterStepCompletedResult;
    };

/**
 * After **`HITL_RESOLVED`** is appended for the **current** `human_approval` step: on **reject**, append
 * **`STEP_FAILED`** and mark the instance **FAILED**; on **approve**, append **`STEP_COMPLETED`** (system)
 * and advance the sequential graph (**`fromHitlResolve`** unlocks orchestration while status is **AWAITING_HUMAN**).
 */
export async function finalizeHitlResolutionAfterAppend(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
  approved: boolean;
  correlationId?: string;
  /** When the resolution was triggered by deadline (not operator); affects `STEP_FAILED` / `STEP_COMPLETED` payload markers. */
  viaTimeout?: boolean;
}): Promise<HitlResolveResult> {
  const txOut = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM askable_wm_instances WHERE id = ${params.instanceId} FOR UPDATE`,
    );

    const inst = await tx.askableWmInstance.findFirst({
      where: { id: params.instanceId, tenantId: params.tenantId },
    });
    if (!inst) {
      return { tag: 'skipped' as const, reason: 'instance_not_found' };
    }
    if (inst.status !== 'AWAITING_HUMAN') {
      return { tag: 'skipped' as const, reason: 'not_awaiting_human' };
    }
    if (inst.currentStepId !== params.stepId) {
      return { tag: 'skipped' as const, reason: 'current_step_mismatch' };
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
      return { tag: 'skipped' as const, reason: 'no_compiled_graph' };
    }

    const step = getWorkflowStepById(def.compiledGraphJson, params.stepId);
    if (!step || step.kind !== 'human_approval') {
      return { tag: 'skipped' as const, reason: 'not_human_approval_step' };
    }

    const agg0 = await tx.askableWmTransition.aggregate({
      where: { instanceId: inst.id },
      _max: { seq: true },
    });
    const lastSeq = agg0._max.seq ?? -1;

    if (!params.approved) {
      const seq = lastSeq + 1;
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq,
          type: 'STEP_FAILED',
          stepId: params.stepId,
          actorType: 'system',
          payloadJson: {
            correlationId: params.correlationId,
            source: params.viaTimeout ? 'hitl_timeout' : 'hitl_rejected',
          } as Prisma.InputJsonValue,
        },
      });
      await tx.askableWmInstance.update({
        where: { id: inst.id },
        data: { status: 'FAILED', currentStepId: null },
      });
      return { tag: 'rejected' as const };
    }

    const seqCompleted = lastSeq + 1;
    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq: seqCompleted,
        type: 'STEP_COMPLETED',
        stepId: params.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          source: params.viaTimeout
            ? 'hitl_timeout_approved'
            : 'hitl_approved',
        } as Prisma.InputJsonValue,
      },
    });

    const { result: advance, redisPayload } = await runAdvanceAfterStepCompletedInTx(
      tx,
      {
        tenantId: params.tenantId,
        instanceId: params.instanceId,
        completedStepId: params.stepId,
        correlationId: params.correlationId,
      },
      { fromHitlResolve: true },
    );

    return { tag: 'approved' as const, advance, redisPayload };
  });

  if (txOut.tag === 'skipped') {
    return { action: 'skipped', reason: txOut.reason };
  }
  if (txOut.tag === 'rejected') {
    return { action: 'rejected' };
  }

  let advance = txOut.advance;
  if (advance.action === 'enqueued_next' && txOut.redisPayload) {
    const redisDispatch = await tryPublishStepDispatch(txOut.redisPayload);
    advance = { ...advance, redisDispatch };
  }

  return { action: 'approved', advance };
}
