import { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import { getWorkflowStepById } from '@repo/lib/gentic/wm';
import {
  runAdvanceAfterStepCompletedInTx,
  type AdvanceAfterStepCompletedResult,
} from '@/lib/wm-orchestrate';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';

export type ParallelMapJoinResult =
  | { action: 'skipped'; reason: string }
  | { action: 'join_pending'; distinctSuccessShards: number; requiredShards: number }
  | { action: 'joined'; advance: AdvanceAfterStepCompletedResult }
  | { action: 'map_failed'; reason: string };

/**
 * When `distinctSuccessShards` reaches `parallelMap.maxShards` for the current `parallelMap` step,
 * append **`JOIN_SATISFIED`** + logical **`STEP_COMPLETED`**, then run the same advance as sequential completion.
 * Serialized with **`SELECT … FOR UPDATE`** on the instance row to avoid double-join under concurrent shard HTTP.
 *
 * Uses an extended Prisma interactive **`$transaction`** timeout: join + advance + HITL enqueue can exceed the
 * default **~5s** on remote Postgres when **`maxShards`** is large.
 */
const WM_PARALLEL_MAP_JOIN_TX = { maxWait: 15_000, timeout: 120_000 } as const;

export async function maybeSatisfyParallelMapJoinAfterShard(params: {
  tenantId: string;
  instanceId: string;
  stepId: string;
  correlationId?: string;
}): Promise<ParallelMapJoinResult> {
  const { joinOutcome, redisPayload } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM askable_wm_instances WHERE id = ${params.instanceId} FOR UPDATE`,
    );

    const inst = await tx.askableWmInstance.findFirst({
      where: { id: params.instanceId, tenantId: params.tenantId },
    });
    if (!inst) {
      return { joinOutcome: { action: 'skipped' as const, reason: 'instance_not_found' }, redisPayload: null };
    }
    if (inst.status !== 'RUNNING' && inst.status !== 'PENDING') {
      return { joinOutcome: { action: 'skipped' as const, reason: 'non_active_status' }, redisPayload: null };
    }
    if (inst.currentStepId !== params.stepId) {
      return { joinOutcome: { action: 'skipped' as const, reason: 'current_step_mismatch' }, redisPayload: null };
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
      return { joinOutcome: { action: 'skipped' as const, reason: 'no_compiled_graph' }, redisPayload: null };
    }

    const step = getWorkflowStepById(def.compiledGraphJson, params.stepId);
    if (!step || step.kind !== 'parallelMap' || !step.parallelMap) {
      return { joinOutcome: { action: 'skipped' as const, reason: 'not_parallel_map_step' }, redisPayload: null };
    }

    const required = step.parallelMap.maxShards;

    const joinDone = await tx.askableWmTransition.findFirst({
      where: {
        instanceId: inst.id,
        type: 'JOIN_SATISFIED',
        stepId: params.stepId,
      },
    });
    if (joinDone) {
      return { joinOutcome: { action: 'skipped' as const, reason: 'join_already_recorded' }, redisPayload: null };
    }

    const stepFailed = await tx.askableWmTransition.findFirst({
      where: {
        instanceId: inst.id,
        stepId: params.stepId,
        type: 'STEP_FAILED',
      },
    });
    if (stepFailed) {
      return { joinOutcome: { action: 'skipped' as const, reason: 'step_already_failed' }, redisPayload: null };
    }

    if (step.parallelMap.joinPolicy === 'all_succeeded') {
      const failedRows = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`
          SELECT id FROM askable_wm_transitions
          WHERE "instanceId" = ${params.instanceId}
            AND "stepId" = ${params.stepId}
            AND type = 'STEP_SHARD_COMPLETED'
            AND COALESCE("payloadJson"->>'shardStatus', 'succeeded') = 'failed'
          LIMIT 1
        `,
      );
      if (failedRows.length > 0) {
        const aggFail = await tx.askableWmTransition.aggregate({
          where: { instanceId: inst.id },
          _max: { seq: true },
        });
        const failSeq = (aggFail._max.seq ?? -1) + 1;
        await tx.askableWmTransition.create({
          data: {
            instanceId: inst.id,
            seq: failSeq,
            type: 'STEP_FAILED',
            stepId: params.stepId,
            actorType: 'system',
            payloadJson: {
              correlationId: params.correlationId,
              source: 'parallel_map_shard',
              joinPolicy: step.parallelMap.joinPolicy,
            } as Prisma.InputJsonValue,
          },
        });
        await tx.askableWmInstance.update({
          where: { id: inst.id },
          data: {
            status: 'FAILED',
            currentStepId: null,
          },
        });
        return {
          joinOutcome: { action: 'map_failed' as const, reason: 'shard_failed' },
          redisPayload: null,
        };
      }
    }

    const countRows = await tx.$queryRaw<{ c: bigint }[]>(
      Prisma.sql`
        SELECT COUNT(DISTINCT "shardId")::bigint AS c
        FROM askable_wm_transitions
        WHERE "instanceId" = ${params.instanceId}
          AND "stepId" = ${params.stepId}
          AND type = 'STEP_SHARD_COMPLETED'
          AND "shardId" IS NOT NULL
          AND COALESCE("payloadJson"->>'shardStatus', 'succeeded') = 'succeeded'
      `,
    );
    const distinctSuccess = Number(countRows[0]?.c ?? 0);
    if (distinctSuccess < required) {
      return {
        joinOutcome: {
          action: 'join_pending' as const,
          distinctSuccessShards: distinctSuccess,
          requiredShards: required,
        },
        redisPayload: null,
      };
    }

    const agg = await tx.askableWmTransition.aggregate({
      where: { instanceId: inst.id },
      _max: { seq: true },
    });
    let seq = (agg._max.seq ?? -1) + 1;

    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq,
        type: 'JOIN_SATISFIED',
        stepId: params.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          requiredShards: required,
          distinctSuccessShards: distinctSuccess,
          joinPolicy: step.parallelMap.joinPolicy,
        } as Prisma.InputJsonValue,
      },
    });
    seq += 1;

    await tx.askableWmTransition.create({
      data: {
        instanceId: inst.id,
        seq,
        type: 'STEP_COMPLETED',
        stepId: params.stepId,
        actorType: 'system',
        payloadJson: {
          correlationId: params.correlationId,
          source: 'parallel_map_join',
          distinctSuccessShards: distinctSuccess,
        } as Prisma.InputJsonValue,
      },
    });

    const { result: advanceResult, redisPayload: dispatchPayload } = await runAdvanceAfterStepCompletedInTx(
      tx,
      {
        tenantId: params.tenantId,
        instanceId: params.instanceId,
        completedStepId: params.stepId,
        correlationId: params.correlationId,
      },
      { fromParallelJoin: true },
    );

    return {
      joinOutcome: { action: 'joined' as const, advance: advanceResult },
      redisPayload: dispatchPayload,
    };
  }, WM_PARALLEL_MAP_JOIN_TX);

  if (joinOutcome.action !== 'joined') {
    return joinOutcome;
  }

  let advance = joinOutcome.advance;
  if (advance.action === 'enqueued_next' && redisPayload) {
    const redisDispatch = await tryPublishStepDispatch(redisPayload);
    advance = { ...advance, redisDispatch };
  }

  return { action: 'joined', advance };
}
