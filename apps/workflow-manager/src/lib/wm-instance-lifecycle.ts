import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  buildWorkflowStepDispatchPayload,
  getWorkflowStepById,
  wmDispatchExtrasFromCompiledStep,
  normalizeWmInstanceInputPayload,
  wmHitlDispatchFallbackTexts,
} from '@repo/lib/gentic/wm';
import { tryPublishOrchestratorWake } from '@/lib/wm-redis';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';
import {
  attachHitlApprovalDraftToDispatchExtras,
  loadLatestAgentOutputBeforeHitlStep,
} from '@/lib/wm-hitl-draft';
import { notifyHitlRequestedWebhook } from '@/lib/wm-hitl-notify';
import {
  incrementWmHttpInstanceInterrupt,
  incrementWmHttpInstancePause,
  incrementWmHttpInstanceResume,
} from '@/lib/wm-metrics';

type WmPrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function lockInstanceRow(tx: WmPrismaTx, instanceId: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT id FROM askable_wm_instances WHERE id = ${instanceId} FOR UPDATE`);
}

async function nextSeq(tx: WmPrismaTx, instanceId: string): Promise<number> {
  const agg = await tx.askableWmTransition.aggregate({
    where: { instanceId },
    _max: { seq: true },
  });
  return (agg._max.seq ?? -1) + 1;
}

export type InstanceLifecycleActor = {
  actorType: 'system' | 'user' | 'executor';
  actorId?: string;
};

export type PauseInstanceResult =
  | { ok: true; instance: NonNullable<Awaited<ReturnType<typeof prisma.askableWmInstance.findFirst>>> }
  | { ok: false; httpStatus: 404 | 409; error: string };

/**
 * **W11** — Operator **pause**: **`RUNNING` → `PAUSED`**. Does not apply while **AWAITING_HUMAN** (use **interrupt** or **HITL_RESOLVED**).
 */
export async function pauseAskableWmInstance(params: {
  tenantId: string;
  instanceId: string;
  correlationId: string;
  reason?: string;
} & InstanceLifecycleActor): Promise<PauseInstanceResult> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      await lockInstanceRow(tx, params.instanceId);
      const inst = await tx.askableWmInstance.findFirst({
        where: { id: params.instanceId, tenantId: params.tenantId },
      });
      if (!inst) {
        return null;
      }
      if (inst.status !== 'RUNNING') {
        return { conflict: true as const, status: inst.status };
      }
      const seq = await nextSeq(tx, inst.id);
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq,
          type: 'PAUSE',
          actorType: params.actorType,
          actorId: params.actorId ?? null,
          payloadJson: {
            correlationId: params.correlationId,
            reason: params.reason ?? undefined,
          } as Prisma.InputJsonValue,
        },
      });
      return tx.askableWmInstance.update({
        where: { id: inst.id },
        data: { status: 'PAUSED' },
      });
    });

    if (!updated) {
      return { ok: false, httpStatus: 404, error: 'Instance not found' };
    }
    if ('conflict' in updated) {
      return {
        ok: false,
        httpStatus: 409,
        error: `pause requires status RUNNING (current: ${updated.status})`,
      };
    }
    incrementWmHttpInstancePause();
    return { ok: true, instance: updated };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'pause_failed';
    return { ok: false, httpStatus: 409, error: msg };
  }
}

export type InterruptInstanceResult =
  | { ok: true; instance: NonNullable<Awaited<ReturnType<typeof prisma.askableWmInstance.findFirst>>> }
  | { ok: false; httpStatus: 404 | 409; error: string };

/**
 * **W11** — Durable **interrupt**: **`RUNNING` | `AWAITING_HUMAN` → `INTERRUPTED`** with reason.
 */
export async function interruptAskableWmInstance(params: {
  tenantId: string;
  instanceId: string;
  correlationId: string;
  reason: string;
} & InstanceLifecycleActor): Promise<InterruptInstanceResult> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      await lockInstanceRow(tx, params.instanceId);
      const inst = await tx.askableWmInstance.findFirst({
        where: { id: params.instanceId, tenantId: params.tenantId },
      });
      if (!inst) {
        return null;
      }
      if (inst.status !== 'RUNNING' && inst.status !== 'AWAITING_HUMAN') {
        return { conflict: true as const, status: inst.status };
      }
      const seq = await nextSeq(tx, inst.id);
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq,
          type: 'INTERRUPT',
          stepId: inst.currentStepId,
          actorType: params.actorType,
          actorId: params.actorId ?? null,
          payloadJson: {
            correlationId: params.correlationId,
            reason: params.reason,
          } as Prisma.InputJsonValue,
        },
      });
      return tx.askableWmInstance.update({
        where: { id: inst.id },
        data: { status: 'INTERRUPTED' },
      });
    });

    if (!updated) {
      return { ok: false, httpStatus: 404, error: 'Instance not found' };
    }
    if ('conflict' in updated) {
      return {
        ok: false,
        httpStatus: 409,
        error: `interrupt requires RUNNING or AWAITING_HUMAN (current: ${updated.status})`,
      };
    }
    incrementWmHttpInstanceInterrupt();
    return { ok: true, instance: updated };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'interrupt_failed';
    return { ok: false, httpStatus: 409, error: msg };
  }
}

export type ResumeInstanceResult =
  | {
      ok: true;
      instance: NonNullable<Awaited<ReturnType<typeof prisma.askableWmInstance.findFirst>>>;
      redisDispatch?: { published: boolean; streamId?: string; error?: string };
      redisWake?: { published: boolean; streamId?: string; error?: string };
    }
  | { ok: false; httpStatus: 404 | 409; error: string };

/**
 * **W11** — **Resume** from **`PAUSED`** or **`INTERRUPTED`**.
 * - From **PAUSED** (always paused from **RUNNING**): **`RUNNING`** and optional Redis **dispatch** for **`currentStepId`**.
 * - From **INTERRUPTED** on **`human_approval`**: **`AWAITING_HUMAN`** (no automation dispatch).
 * - From **INTERRUPTED** otherwise: **`RUNNING`** + dispatch when **`currentStepId`** is set.
 */
export async function resumeAskableWmInstance(params: {
  tenantId: string;
  instanceId: string;
  correlationId: string;
  reason?: string;
} & InstanceLifecycleActor): Promise<ResumeInstanceResult> {
  try {
    const txOut = await prisma.$transaction(async (tx) => {
      await lockInstanceRow(tx, params.instanceId);
      const inst = await tx.askableWmInstance.findFirst({
        where: { id: params.instanceId, tenantId: params.tenantId },
      });
      if (!inst) {
        return null;
      }
      if (inst.status !== 'PAUSED' && inst.status !== 'INTERRUPTED') {
        return { conflict: true as const, status: inst.status };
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
        return { noGraph: true as const };
      }

      const step = inst.currentStepId
        ? getWorkflowStepById(def.compiledGraphJson, inst.currentStepId)
        : null;
      const resumeHumanHitl =
        inst.status === 'INTERRUPTED' && step?.kind === 'human_approval' && Boolean(inst.currentStepId);

      const nextStatus = resumeHumanHitl ? 'AWAITING_HUMAN' : 'RUNNING';

      const seq = await nextSeq(tx, inst.id);
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq,
          type: 'RESUME',
          stepId: inst.currentStepId,
          actorType: params.actorType,
          actorId: params.actorId ?? null,
          payloadJson: {
            correlationId: params.correlationId,
            priorStatus: inst.status,
            nextStatus,
            reason: params.reason ?? undefined,
          } as Prisma.InputJsonValue,
        },
      });

      const updated = await tx.askableWmInstance.update({
        where: { id: inst.id },
        data: { status: nextStatus },
      });

      return { updated, resumeHumanHitl, def, step };
    });

    if (!txOut) {
      return { ok: false, httpStatus: 404, error: 'Instance not found' };
    }
    if ('conflict' in txOut) {
      return {
        ok: false,
        httpStatus: 409,
        error: `resume requires PAUSED or INTERRUPTED (current: ${txOut.status})`,
      };
    }
    if ('noGraph' in txOut) {
      return { ok: false, httpStatus: 409, error: 'Definition graph missing for instance' };
    }

    const { updated, resumeHumanHitl, def, step } = txOut;

    let redisDispatch: { published: boolean; streamId?: string; error?: string } | undefined;
    if (updated.status === 'RUNNING' && updated.currentStepId && step) {
      const instInput = normalizeWmInstanceInputPayload(updated.inputPayloadJson);
      const hitlFallbackTexts =
        step.kind === 'human_approval'
          ? wmHitlDispatchFallbackTexts({
              sourceMarkdown: def.sourceMarkdown,
              stepTitle: step.title,
              inputPayloadJson: instInput,
            })
          : [];
      let dispatchExtras = wmDispatchExtrasFromCompiledStep(step, {
        fallbackTexts: hitlFallbackTexts.length ? hitlFallbackTexts : undefined,
      });
      if (step.kind === 'human_approval') {
        const draft = await loadLatestAgentOutputBeforeHitlStep(
          prisma,
          updated.id,
          step.stepId,
        );
        dispatchExtras = attachHitlApprovalDraftToDispatchExtras(dispatchExtras, draft);
      }
      redisDispatch = await tryPublishStepDispatch(
        buildWorkflowStepDispatchPayload({
          tenantId: updated.tenantId,
          instanceId: updated.id,
          correlationId: params.correlationId,
          definitionKey: updated.definitionKey,
          definitionVersion: updated.definitionVersion,
          policySnapshotHash: def.policySnapshotHash,
          workflowClass: def.workflowClass,
          userId: updated.userId,
          stepId: updated.currentStepId,
          stepOrder: step.order,
          stepKind: step.kind,
          parallelMap: step.parallelMap,
          ...dispatchExtras,
          ...(instInput ? { inputPayloadJson: instInput } : {}),
        }),
      );
    }

    const redisWake = await tryPublishOrchestratorWake({
      tenantId: updated.tenantId,
      instanceId: updated.id,
      correlationId: params.correlationId,
    });

    if (resumeHumanHitl && updated.currentStepId) {
      const hitlRow = await prisma.askableWmTransition.findFirst({
        where: { instanceId: updated.id, stepId: updated.currentStepId, type: 'HITL_REQUESTED' },
        orderBy: { seq: 'desc' },
      });
      const p = hitlRow?.payloadJson;
      const resumeTokenSha256 =
        p && typeof p === 'object' && !Array.isArray(p) && typeof (p as Record<string, unknown>)['resumeTokenSha256'] === 'string'
          ? String((p as Record<string, unknown>)['resumeTokenSha256'])
          : undefined;
      const expRaw =
        p && typeof p === 'object' && !Array.isArray(p) ? (p as Record<string, unknown>)['hitlExpiresAt'] : undefined;
      void notifyHitlRequestedWebhook({
        tenantId: updated.tenantId,
        instanceId: updated.id,
        stepId: updated.currentStepId,
        definitionKey: updated.definitionKey,
        definitionVersion: updated.definitionVersion,
        correlationId: params.correlationId,
        hitlExpiresAt: typeof expRaw === 'string' ? expRaw : undefined,
        resumeTokenSha256,
      });
    }

    incrementWmHttpInstanceResume();
    return { ok: true, instance: updated, redisDispatch, redisWake };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'resume_failed';
    return { ok: false, httpStatus: 409, error: msg };
  }
}
