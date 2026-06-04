import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import type { WorkflowCompletionEnvelope } from '@repo/lib/gentic/wm';
import { advanceAfterStepCompleted } from '@/lib/wm-orchestrate';
import { maybeSatisfyParallelMapJoinAfterShard, type ParallelMapJoinResult } from '@/lib/wm-parallel-join';
import {
  finalizeStepFailureAfterAppend,
  type FinalizeStepFailureResult,
} from '@/lib/wm-step-failure';
import { maybeRetryStepAfterFailedCompletion, type StepRetryResult } from '@/lib/wm-step-retry';
import { finalizeHitlResolutionAfterAppend, type HitlResolveResult } from '@/lib/wm-hitl';
import { notifyHitlIfAwaitingFromAdvance } from '@/lib/wm-hitl-notify';

const INSTANCE_STATUSES = [
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'INTERRUPTED',
  'COMPENSATING',
  'AWAITING_HUMAN',
  'PAUSED',
] as const;

export type AppendCompletionParams = {
  tenantId: string;
  instanceId: string;
  type: string;
  stepId?: string | null;
  shardId?: string | null;
  actorType: 'system' | 'user' | 'executor';
  actorId?: string | null;
  payloadJson?: Record<string, unknown> | null;
  nextInstanceStatus?: (typeof INSTANCE_STATUSES)[number];
  nextCurrentStepId?: string | null;
  /** When set, skip append if this stream id was already persisted (at-least-once dedupe). */
  redisStreamId?: string | null;
  /** When set (or present in `payloadJson.completionDedupeKey`), skip append if already persisted for this instance. */
  completionDedupeKey?: string | null;
};

export type StreamApplyResult =
  | { kind: 'skip'; reason: string }
  | { kind: 'duplicate' }
  | {
      kind: 'applied';
      transitionSeq: number;
      parallelMapJoin?: ParallelMapJoinResult;
      stepFailure?: FinalizeStepFailureResult;
      stepRetry?: StepRetryResult;
      hitlResolve?: HitlResolveResult;
    }
  | { kind: 'instance_missing' };

function pickCompletionDedupeKey(
  payloadJson?: Record<string, unknown> | null,
  explicit?: string | null,
): string | undefined {
  const ex = explicit?.trim();
  if (ex) return ex;
  const v = payloadJson?.completionDedupeKey;
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;
}

type CompletionDuplicateProbe = {
  instanceId: string;
  type: string;
  dedupeKey?: string;
  redisStreamId?: string | null;
  stepId?: string | null;
  shardId?: string | null;
};

/** True when Prisma reports `(instanceId, seq)` unique violation on `askable_wm_transitions`. */
export function isWmTransitionSeqUniqueViolation(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }
  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.includes('instanceId') && target.includes('seq');
  }
  const msg = error.message;
  return msg.includes('instanceId') && msg.includes('seq');
}

async function hasExistingCompletionTransition(
  db: Pick<typeof prisma, '$queryRaw'>,
  probe: CompletionDuplicateProbe,
): Promise<boolean> {
  const redisStreamId = probe.redisStreamId?.trim();
  if (redisStreamId) {
    const dup = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT id FROM askable_wm_transitions
        WHERE "instanceId" = ${probe.instanceId}
        AND COALESCE("payloadJson"->>'redisStreamId', '') = ${redisStreamId}
        LIMIT 1
      `,
    );
    if (dup.length > 0) return true;
  }

  const dedupeKey = probe.dedupeKey?.trim();
  if (dedupeKey) {
    const dup = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT id FROM askable_wm_transitions
        WHERE "instanceId" = ${probe.instanceId}
        AND COALESCE("payloadJson"->>'completionDedupeKey', '') = ${dedupeKey}
        LIMIT 1
      `,
    );
    if (dup.length > 0) return true;
  }

  const stepId = probe.stepId?.trim();
  if (probe.type === 'STEP_FAILED' && stepId) {
    const dup = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT id FROM askable_wm_transitions
        WHERE "instanceId" = ${probe.instanceId}
          AND type = 'STEP_FAILED'
          AND "stepId" = ${stepId}
        LIMIT 1
      `,
    );
    if (dup.length > 0) return true;
  }

  if (probe.type === 'HITL_RESOLVED' && stepId) {
    const dup = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT id FROM askable_wm_transitions
        WHERE "instanceId" = ${probe.instanceId}
          AND type = 'HITL_RESOLVED'
          AND "stepId" = ${stepId}
        LIMIT 1
      `,
    );
    if (dup.length > 0) return true;
  }

  const shardId = probe.shardId?.trim();
  if (probe.type === 'STEP_SHARD_COMPLETED' && stepId && shardId) {
    const dup = await db.$queryRaw<{ id: string }[]>(
      Prisma.sql`
        SELECT id FROM askable_wm_transitions
        WHERE "instanceId" = ${probe.instanceId}
          AND type = 'STEP_SHARD_COMPLETED'
          AND "stepId" = ${stepId}
          AND "shardId" = ${shardId}
        LIMIT 1
      `,
    );
    if (dup.length > 0) return true;
  }

  return false;
}

async function loadInstanceForCompletion(
  instanceId: string,
  tenantId: string,
): Promise<NonNullable<Awaited<ReturnType<typeof prisma.askableWmInstance.findFirst>>>> {
  const inst = await prisma.askableWmInstance.findFirst({
    where: { id: instanceId, tenantId },
  });
  if (!inst) {
    throw new Error('INSTANCE_NOT_FOUND');
  }
  return inst;
}

export function classifyRedisCompletionEnvelope(
  envelope: WorkflowCompletionEnvelope,
): 'persist' | 'skip_wake' | 'skip_http_echo' {
  if (envelope.type === 'ORCHESTRATOR_WAKE') return 'skip_wake';
  const src = envelope.payloadJson?.source;
  if (src === 'workflow-manager-http-ingest') return 'skip_http_echo';
  return 'persist';
}

export async function appendCompletionAndUpdateInstance(
  params: AppendCompletionParams,
): Promise<{
  transitionSeq: number;
  instance: NonNullable<Awaited<ReturnType<typeof prisma.askableWmInstance.findFirst>>>;
  skippedDuplicate: boolean;
}> {
  const dedupeKey = pickCompletionDedupeKey(params.payloadJson, params.completionDedupeKey);
  const probe: CompletionDuplicateProbe = {
    instanceId: params.instanceId,
    type: params.type,
    dedupeKey,
    redisStreamId: params.redisStreamId,
    stepId: params.stepId,
    shardId: params.shardId,
  };

  if (await hasExistingCompletionTransition(prisma, probe)) {
    const inst = await loadInstanceForCompletion(params.instanceId, params.tenantId);
    return { transitionSeq: -1, instance: inst, skippedDuplicate: true };
  }

  try {
    const { transitionSeq, instance } = await prisma.$transaction(async (tx) => {
      const inst = await tx.askableWmInstance.findFirst({
        where: { id: params.instanceId, tenantId: params.tenantId },
      });
      if (!inst) {
        throw new Error('INSTANCE_NOT_FOUND');
      }

      if (await hasExistingCompletionTransition(tx, probe)) {
        return { transitionSeq: -1, instance: inst, skippedDuplicate: true as const };
      }

      const agg = await tx.askableWmTransition.aggregate({
        where: { instanceId: params.instanceId },
        _max: { seq: true },
      });
      const nextSeq = (agg._max.seq ?? -1) + 1;

      await tx.askableWmTransition.create({
        data: {
          instanceId: params.instanceId,
          seq: nextSeq,
          type: params.type,
          stepId: params.stepId ?? undefined,
          shardId: params.shardId ?? undefined,
          payloadJson:
            params.payloadJson === undefined || params.payloadJson === null
              ? undefined
              : (params.payloadJson as Prisma.InputJsonValue),
          actorType: params.actorType,
          actorId: params.actorId ?? undefined,
        },
      });

      const data: Prisma.AskableWmInstanceUpdateInput = {};
      if (params.nextInstanceStatus) {
        data.status = params.nextInstanceStatus;
      }
      if (params.nextCurrentStepId !== undefined) {
        data.currentStepId = params.nextCurrentStepId;
      }

      const updated =
        Object.keys(data).length > 0
          ? await tx.askableWmInstance.update({
              where: { id: inst.id },
              data,
            })
          : inst;

      return { transitionSeq: nextSeq, instance: updated, skippedDuplicate: false as const };
    });

    if (transitionSeq === -1) {
      return { transitionSeq, instance, skippedDuplicate: true };
    }
    return { transitionSeq, instance, skippedDuplicate: false };
  } catch (error) {
    if (
      isWmTransitionSeqUniqueViolation(error) &&
      (await hasExistingCompletionTransition(prisma, probe))
    ) {
      const inst = await loadInstanceForCompletion(
        params.instanceId,
        params.tenantId,
      );
      return { transitionSeq: -1, instance: inst, skippedDuplicate: true };
    }
    throw error;
  }
}

export async function applyRedisStreamCompletionEnvelope(
  redisEntryId: string,
  envelope: WorkflowCompletionEnvelope,
): Promise<StreamApplyResult> {
  const cls = classifyRedisCompletionEnvelope(envelope);
  if (cls === 'skip_wake') {
    return { kind: 'skip', reason: 'orchestrator_wake' };
  }
  if (cls === 'skip_http_echo') {
    return { kind: 'skip', reason: 'http_fanout_echo' };
  }

  const inst = await prisma.askableWmInstance.findFirst({
    where: { id: envelope.instanceId, tenantId: envelope.tenantId },
  });
  if (!inst) {
    return { kind: 'instance_missing' };
  }

  try {
    const mergedPayload = {
      ...(envelope.payloadJson ?? {}),
      redisStreamId: redisEntryId,
      correlationId: envelope.correlationId,
      completionStatus: envelope.status,
      resultRef: envelope.resultRef,
      ...(envelope.type === 'STEP_COMPLETED' && envelope.status
        ? { executionStatus: envelope.status }
        : {}),
      ...(envelope.type === 'STEP_SHARD_COMPLETED'
        ? {
            shardStatus: envelope.status === 'failed' ? 'failed' : 'succeeded',
          }
        : {}),
    };

    const r = await appendCompletionAndUpdateInstance({
      tenantId: envelope.tenantId,
      instanceId: envelope.instanceId,
      type: envelope.type,
      stepId: envelope.stepId,
      shardId: envelope.shardId,
      actorType: 'executor',
      actorId: undefined,
      payloadJson: mergedPayload,
      redisStreamId: redisEntryId,
    });

    if (r.skippedDuplicate) {
      const allowShardJoin =
        envelope.type === 'STEP_SHARD_COMPLETED' && Boolean(envelope.stepId?.trim());
      const allowStepFail =
        envelope.type === 'STEP_FAILED' && Boolean(envelope.stepId?.trim());
      const allowStepRetry =
        envelope.type === 'STEP_COMPLETED' &&
        Boolean(envelope.stepId?.trim()) &&
        (envelope.status === 'failed' || envelope.status === 'retry');
      const allowHitl =
        envelope.type === 'HITL_RESOLVED' && Boolean(envelope.stepId?.trim());
      if (!allowShardJoin && !allowStepFail && !allowStepRetry && !allowHitl) {
        return { kind: 'duplicate' };
      }
    }

    let parallelMapJoin: ParallelMapJoinResult | undefined;
    if (envelope.type === 'STEP_SHARD_COMPLETED' && envelope.stepId?.trim()) {
      parallelMapJoin = await maybeSatisfyParallelMapJoinAfterShard({
        tenantId: envelope.tenantId,
        instanceId: envelope.instanceId,
        stepId: envelope.stepId.trim(),
        correlationId: envelope.correlationId,
      });
      if (parallelMapJoin.action === 'joined') {
        notifyHitlIfAwaitingFromAdvance({
          tenantId: envelope.tenantId,
          instanceId: envelope.instanceId,
          definitionKey: inst.definitionKey,
          definitionVersion: inst.definitionVersion,
          correlationId: envelope.correlationId,
          advance: parallelMapJoin.advance,
        });
      }
    }

    let stepFailure: FinalizeStepFailureResult | undefined;
    if (envelope.type === 'STEP_FAILED' && envelope.stepId?.trim()) {
      stepFailure = await finalizeStepFailureAfterAppend({
        tenantId: envelope.tenantId,
        instanceId: envelope.instanceId,
        stepId: envelope.stepId.trim(),
      });
    }

    let hitlResolve: HitlResolveResult | undefined;
    const hitlStepId = envelope.stepId?.trim() ?? '';
    const needsHitlFinalize =
      envelope.type === 'HITL_RESOLVED' &&
      hitlStepId.length > 0 &&
      (!r.skippedDuplicate ||
        (inst.status === 'AWAITING_HUMAN' && inst.currentStepId === hitlStepId));
    if (needsHitlFinalize) {
      const raw = envelope.payloadJson?.['approved'];
      const approved = raw === true;
      const rejected = raw === false;
      const viaTimeout = envelope.payloadJson?.['resolution'] === 'timed_out';
      if (approved || rejected) {
        hitlResolve = await finalizeHitlResolutionAfterAppend({
          tenantId: envelope.tenantId,
          instanceId: envelope.instanceId,
          stepId: hitlStepId,
          approved,
          correlationId: envelope.correlationId,
          viaTimeout,
        });
        if (hitlResolve.action === 'approved') {
          notifyHitlIfAwaitingFromAdvance({
            tenantId: envelope.tenantId,
            instanceId: envelope.instanceId,
            definitionKey: inst.definitionKey,
            definitionVersion: inst.definitionVersion,
            correlationId: envelope.correlationId,
            advance: hitlResolve.advance,
          });
        }
      }
    }

    const failedStepCompletion =
      envelope.type === 'STEP_COMPLETED' &&
      Boolean(envelope.stepId?.trim()) &&
      (envelope.status === 'failed' || envelope.status === 'retry');

    let stepRetry: StepRetryResult | undefined;
    if (failedStepCompletion && !r.skippedDuplicate) {
      stepRetry = await maybeRetryStepAfterFailedCompletion({
        tenantId: envelope.tenantId,
        instanceId: envelope.instanceId,
        stepId: envelope.stepId!.trim(),
        correlationId: envelope.correlationId,
      });
    }

    if (
      !r.skippedDuplicate &&
      envelope.type === 'STEP_COMPLETED' &&
      envelope.stepId &&
      envelope.status !== 'failed' &&
      envelope.status !== 'retry'
    ) {
      const advanceResult = await advanceAfterStepCompleted({
        tenantId: envelope.tenantId,
        instanceId: envelope.instanceId,
        completedStepId: envelope.stepId,
        correlationId: envelope.correlationId,
      });
      notifyHitlIfAwaitingFromAdvance({
        tenantId: envelope.tenantId,
        instanceId: envelope.instanceId,
        definitionKey: inst.definitionKey,
        definitionVersion: inst.definitionVersion,
        correlationId: envelope.correlationId,
        advance: advanceResult,
      });
    }

    return { kind: 'applied', transitionSeq: r.transitionSeq, parallelMapJoin, stepFailure, stepRetry, hitlResolve };
  } catch (e) {
    if (e instanceof Error && e.message === 'INSTANCE_NOT_FOUND') {
      return { kind: 'instance_missing' };
    }
    throw e;
  }
}
