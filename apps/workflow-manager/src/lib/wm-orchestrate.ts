import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  buildHumanApprovalHitlPayload,
  buildWorkflowStepDispatchPayload,
  getNextStepAfter,
  getWorkflowStepById,
  wmDispatchExtrasFromCompiledStep,
  hitlNotifyFieldsFromStepConfig,
  normalizeWmInstanceInputPayload,
  wmHitlDispatchFallbackTexts,
} from '@repo/lib/gentic/wm';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';
import {
  attachHitlApprovalDraftToDispatchExtras,
  loadAgentOutputForCompletedStep,
} from '@/lib/wm-hitl-draft';
import {
  enrichLeadEmailSendDispatchExtras,
  loadLeadEmailSendContext,
} from '@/lib/wm-lead-email-send';
import { isLeadEmailSendStep } from '@repo/lib/gentic/wm';

type WmPrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const SKIP_ADVANCE_STATUS = new Set(['COMPLETED', 'FAILED', 'INTERRUPTED']);

export type AdvanceAfterStepCompletedResult = {
  action: 'enqueued_next' | 'completed' | 'skipped';
  reason?: string;
  nextStepId?: string;
  redisDispatch?: { published: boolean; streamId?: string; error?: string };
  /** Present when the enqueued step is **`human_approval`**: plaintext token is shown once (store durably only the hash on `HITL_REQUESTED`). */
  hitlAwaiting?: {
    stepId: string;
    resumeToken: string;
    expiresAt?: string;
    /** For optional **W10** webhook (never send plaintext token off-box). */
    resumeTokenSha256?: string;
  };
};

export type RunAdvanceInTxOptions = {
  /** When true, allow advancing past a `parallelMap` step (caller already persisted join + logical completion). */
  fromParallelJoin?: boolean;
  /** When true, allow advancing while status is **AWAITING_HUMAN** (after HITL approval path persisted `STEP_COMPLETED`). */
  fromHitlResolve?: boolean;
};

/**
 * After a durable `STEP_COMPLETED` for `completedStepId`, enqueue the next step or complete the instance.
 * Requires `instance.currentStepId === completedStepId` (Phase 1 guard).
 * External `STEP_COMPLETED` on a `parallelMap` step is ignored; use shard join path instead.
 */
export async function runAdvanceAfterStepCompletedInTx(
  tx: WmPrismaTx,
  params: {
    tenantId: string;
    instanceId: string;
    completedStepId: string;
    correlationId?: string;
  },
  opts?: RunAdvanceInTxOptions,
): Promise<{
  result: AdvanceAfterStepCompletedResult;
  redisPayload: Parameters<typeof tryPublishStepDispatch>[0] | null;
}> {
  let redisPayload: Parameters<typeof tryPublishStepDispatch>[0] | null = null;

  const inst = await tx.askableWmInstance.findFirst({
    where: { id: params.instanceId, tenantId: params.tenantId },
  });
  if (!inst) {
    return { result: { action: 'skipped', reason: 'instance_not_found' }, redisPayload: null };
  }
  const instInput = normalizeWmInstanceInputPayload(inst.inputPayloadJson);
  if (SKIP_ADVANCE_STATUS.has(inst.status)) {
    return { result: { action: 'skipped', reason: 'terminal_status' }, redisPayload: null };
  }
  if (inst.status === 'PAUSED' || inst.status === 'COMPENSATING') {
    return { result: { action: 'skipped', reason: 'non_running_status' }, redisPayload: null };
  }
  if (inst.status === 'AWAITING_HUMAN' && !opts?.fromHitlResolve) {
    return { result: { action: 'skipped', reason: 'awaiting_human' }, redisPayload: null };
  }
  if (!params.completedStepId) {
    return { result: { action: 'skipped', reason: 'missing_completed_step_id' }, redisPayload: null };
  }
  if (inst.currentStepId !== params.completedStepId) {
    return { result: { action: 'skipped', reason: 'current_step_mismatch' }, redisPayload: null };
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
    return { result: { action: 'skipped', reason: 'no_compiled_graph' }, redisPayload: null };
  }

  if (!opts?.fromParallelJoin) {
    const graphStep = getWorkflowStepById(def.compiledGraphJson, params.completedStepId);
    if (graphStep?.kind === 'parallelMap') {
      return {
        result: { action: 'skipped', reason: 'parallel_map_step_requires_join_shard_completion' },
        redisPayload: null,
      };
    }
  }

  const next = getNextStepAfter(def.compiledGraphJson, params.completedStepId);
  const agg = await tx.askableWmTransition.aggregate({
    where: { instanceId: inst.id },
    _max: { seq: true },
  });
  const nextSeq = (agg._max.seq ?? -1) + 1;

  if (next) {
    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq: nextSeq,
        type: 'STEP_ENQUEUED',
        stepId: next.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          triggeredBy: 'STEP_COMPLETED',
          completedStepId: params.completedStepId,
          stepKind: next.kind,
          parallelMap: next.parallelMap ?? undefined,
        } as Prisma.InputJsonValue,
      },
    });
    let seqCursor = nextSeq;
    if (next.kind === 'human_approval') {
      seqCursor += 1;
      const hitlPayload = buildHumanApprovalHitlPayload({
        correlationId: params.correlationId,
        triggeredBy: 'STEP_COMPLETED',
        completedStepId: params.completedStepId,
        timeoutSeconds: next.timeoutSeconds,
      });
      const hitlAwaiting = {
        stepId: next.stepId,
        resumeToken: hitlPayload.plainResumeToken,
        expiresAt:
          typeof hitlPayload.payloadJson.hitlExpiresAt === 'string'
            ? hitlPayload.payloadJson.hitlExpiresAt
            : undefined,
        resumeTokenSha256:
          typeof hitlPayload.payloadJson.resumeTokenSha256 === 'string'
            ? hitlPayload.payloadJson.resumeTokenSha256
            : undefined,
      };
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq: seqCursor,
          type: 'HITL_REQUESTED',
          stepId: next.stepId,
          actorType: 'system',
          payloadJson: hitlPayload.payloadJson as Prisma.InputJsonValue,
        },
      });
      await tx.askableWmInstance.update({
        where: { id: inst.id },
        data: {
          currentStepId: next.stepId,
          status: 'AWAITING_HUMAN',
        },
      });
      const priorDraft = await loadAgentOutputForCompletedStep(
        tx,
        inst.id,
        params.completedStepId,
      );
      const hitlExtras = attachHitlApprovalDraftToDispatchExtras(
        wmDispatchExtrasFromCompiledStep(next, {
          fallbackTexts: wmHitlDispatchFallbackTexts({
            sourceMarkdown: def.sourceMarkdown,
            stepTitle: next.title,
            inputPayloadJson: instInput,
          }),
        }),
        priorDraft,
      );
      redisPayload = buildWorkflowStepDispatchPayload({
        tenantId: inst.tenantId,
        instanceId: inst.id,
        correlationId: params.correlationId,
        definitionKey: inst.definitionKey,
        definitionVersion: inst.definitionVersion,
        policySnapshotHash: def.policySnapshotHash,
        workflowClass: def.workflowClass,
        userId: inst.userId,
        stepId: next.stepId,
        stepOrder: next.order,
        stepKind: next.kind,
        parallelMap: next.parallelMap,
        ...hitlExtras,
        hitlResumeToken: hitlAwaiting.resumeToken,
        hitlExpiresAt: hitlAwaiting.expiresAt,
        ...(instInput ? { inputPayloadJson: instInput } : {}),
      });
      return {
        result: { action: 'enqueued_next', nextStepId: next.stepId, hitlAwaiting },
        redisPayload,
      };
    }
    await tx.askableWmInstance.update({
      where: { id: inst.id },
      data: {
        currentStepId: next.stepId,
        status: 'RUNNING',
      },
    });
    let sequentialExtras = wmDispatchExtrasFromCompiledStep(next);
    if (isLeadEmailSendStep(next, inst.definitionKey)) {
      const sendCtx = await loadLeadEmailSendContext(tx, inst.id, instInput);
      sequentialExtras = enrichLeadEmailSendDispatchExtras(sequentialExtras, sendCtx);
    }
    redisPayload = buildWorkflowStepDispatchPayload({
      tenantId: inst.tenantId,
      instanceId: inst.id,
      correlationId: params.correlationId,
      definitionKey: inst.definitionKey,
      definitionVersion: inst.definitionVersion,
      policySnapshotHash: def.policySnapshotHash,
      workflowClass: def.workflowClass,
      userId: inst.userId,
      stepId: next.stepId,
      stepOrder: next.order,
      stepKind: next.kind,
      parallelMap: next.parallelMap,
      ...sequentialExtras,
      ...(instInput ? { inputPayloadJson: instInput } : {}),
    });
    return {
      result: { action: 'enqueued_next', nextStepId: next.stepId },
      redisPayload,
    };
  }

  await tx.askableWmTransition.create({
    data: {
      instanceId: inst.id,
      seq: nextSeq,
      type: 'WORKFLOW_COMPLETED',
      actorType: 'system',
      payloadJson: {
        correlationId: params.correlationId,
        completedStepId: params.completedStepId,
      } as Prisma.InputJsonValue,
    },
  });
  await tx.askableWmInstance.update({
    where: { id: inst.id },
    data: {
      status: 'COMPLETED',
      currentStepId: null,
    },
  });
  return { result: { action: 'completed' }, redisPayload: null };
}

const WM_ADVANCE_AFTER_STEP_TX = { maxWait: 15_000, timeout: 60_000 } as const;

export async function advanceAfterStepCompleted(
  params: {
    tenantId: string;
    instanceId: string;
    completedStepId: string;
    correlationId?: string;
  },
  opts?: RunAdvanceInTxOptions,
): Promise<AdvanceAfterStepCompletedResult> {
  const { result, redisPayload } = await prisma.$transaction(
    (tx) => runAdvanceAfterStepCompletedInTx(tx, params, opts),
    WM_ADVANCE_AFTER_STEP_TX,
  );

  if (result.action !== 'enqueued_next' || !redisPayload) {
    return result;
  }

  const redisDispatch = await tryPublishStepDispatch(redisPayload);
  return { ...result, redisDispatch };
}
