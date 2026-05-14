import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { publishWorkflowCompletionMessage, createWmRedisClient } from '@repo/lib/gentic/wm';
import { getWorkflowManagerRedisUrl } from '@/lib/env';
import { appendCompletionAndUpdateInstance } from '@/lib/wm-apply-completion';
import { advanceAfterStepCompleted } from '@/lib/wm-orchestrate';
import { maybeSatisfyParallelMapJoinAfterShard } from '@/lib/wm-parallel-join';
import { finalizeStepFailureAfterAppend } from '@/lib/wm-step-failure';
import { maybeRetryStepAfterFailedCompletion, type StepRetryResult } from '@/lib/wm-step-retry';

const actorTypeSchema = z.enum(['system', 'user', 'executor']);

const instanceStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'INTERRUPTED',
  'COMPENSATING',
  'AWAITING_HUMAN',
  'PAUSED',
]);

const postBody = z
  .object({
    tenantId: z.string().min(1).max(256),
    instanceId: z.string().min(1).max(128),
    type: z.string().min(1).max(128),
    stepId: z.string().max(256).optional(),
    shardId: z.string().max(256).optional(),
    actorType: actorTypeSchema.default('executor'),
    actorId: z.string().max(256).optional(),
    payloadJson: z.record(z.unknown()).optional(),
    nextInstanceStatus: instanceStatusSchema.optional(),
    nextCurrentStepId: z.string().max(256).nullable().optional(),
    /** For `STEP_COMPLETED`: `failed` or `retry` triggers bounded step retry (sequential steps only). Default `succeeded`. */
    executionStatus: z.enum(['succeeded', 'failed', 'retry']).optional(),
    /** Idempotent replay: same instance + key → second call is a no-op (no duplicate transition, no duplicate advance). */
    completionDedupeKey: z.string().min(1).max(512).optional(),
    /** When true (default for STEP_COMPLETED), advance to next step or complete workflow after append. Ignored if `nextInstanceStatus` is set. */
    advanceOrchestrator: z.boolean().optional(),
    /** If true (default), mirror the same envelope to Redis when WORKFLOW_MANAGER_REDIS_URL is set */
    publishToRedis: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'STEP_SHARD_COMPLETED') {
      if (!data.stepId?.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'stepId is required when type is STEP_SHARD_COMPLETED',
          path: ['stepId'],
        });
      }
      if (!data.shardId?.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'shardId is required when type is STEP_SHARD_COMPLETED',
          path: ['shardId'],
        });
      }
    }
    if (data.type === 'STEP_FAILED' && !data.stepId?.trim()) {
      ctx.addIssue({
        code: 'custom',
        message: 'stepId is required when type is STEP_FAILED',
        path: ['stepId'],
      });
    }
    if (
      (data.executionStatus === 'failed' || data.executionStatus === 'retry') &&
      data.type === 'STEP_COMPLETED' &&
      !data.stepId?.trim()
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'stepId is required when executionStatus is failed or retry',
        path: ['stepId'],
      });
    }
  });

export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);

  let body: z.infer<typeof postBody>;
  try {
    body = postBody.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: 'Invalid body', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const publishToRedis = body.publishToRedis !== false;

  try {
    const inst = await prisma.askableWmInstance.findFirst({
      where: { id: body.instanceId, tenantId: body.tenantId },
    });
    if (!inst) {
      return NextResponse.json(
        { error: 'Instance not found for tenant', correlationId },
        { status: 404, headers: { 'X-Correlation-Id': correlationId } },
      );
    }

    const mergedPayload = {
      ...(body.payloadJson ?? {}),
      ...(body.completionDedupeKey ? { completionDedupeKey: body.completionDedupeKey } : {}),
      ...(body.executionStatus ? { executionStatus: body.executionStatus } : {}),
      ...(body.type === 'STEP_SHARD_COMPLETED'
        ? {
            shardStatus:
              body.payloadJson && body.payloadJson['shardStatus'] === 'failed' ? 'failed' : 'succeeded',
          }
        : {}),
    };

    const { transitionSeq, instance, skippedDuplicate } = await appendCompletionAndUpdateInstance({
      tenantId: body.tenantId,
      instanceId: body.instanceId,
      type: body.type,
      stepId: body.stepId,
      shardId: body.shardId,
      actorType: body.actorType,
      actorId: body.actorId,
      payloadJson: mergedPayload,
      nextInstanceStatus: body.nextInstanceStatus,
      nextCurrentStepId: body.nextCurrentStepId,
      completionDedupeKey: body.completionDedupeKey,
    });

    let advance:
      | Awaited<ReturnType<typeof advanceAfterStepCompleted>>
      | undefined;
    let parallelMapJoin: Awaited<ReturnType<typeof maybeSatisfyParallelMapJoinAfterShard>> | undefined;
    let stepFailure: Awaited<ReturnType<typeof finalizeStepFailureAfterAppend>> | undefined;
    let stepRetry: StepRetryResult | undefined;

    const executionFailed =
      body.type === 'STEP_COMPLETED' &&
      Boolean(body.stepId?.trim()) &&
      (body.executionStatus === 'failed' ||
        body.executionStatus === 'retry' ||
        body.payloadJson?.['executionStatus'] === 'failed' ||
        body.payloadJson?.['executionStatus'] === 'retry');

    if (body.type === 'STEP_SHARD_COMPLETED' && body.stepId?.trim()) {
      parallelMapJoin = await maybeSatisfyParallelMapJoinAfterShard({
        tenantId: body.tenantId,
        instanceId: body.instanceId,
        stepId: body.stepId.trim(),
        correlationId,
      });
    }

    if (body.type === 'STEP_FAILED' && body.stepId?.trim()) {
      stepFailure = await finalizeStepFailureAfterAppend({
        tenantId: body.tenantId,
        instanceId: body.instanceId,
        stepId: body.stepId.trim(),
      });
    }

    if (!skippedDuplicate && body.type === 'STEP_COMPLETED' && body.stepId && !body.nextInstanceStatus) {
      if (executionFailed) {
        stepRetry = await maybeRetryStepAfterFailedCompletion({
          tenantId: body.tenantId,
          instanceId: body.instanceId,
          stepId: body.stepId.trim(),
          correlationId,
        });
      } else if (body.advanceOrchestrator !== false) {
        advance = await advanceAfterStepCompleted({
          tenantId: body.tenantId,
          instanceId: body.instanceId,
          completedStepId: body.stepId,
          correlationId,
        });
      }
    }

    const instanceOut = await prisma.askableWmInstance.findFirst({
      where: { id: body.instanceId, tenantId: body.tenantId },
    });
    let redisStreamId: string | undefined;
    if (publishToRedis && !skippedDuplicate) {
      const url = getWorkflowManagerRedisUrl();
      if (url) {
        const redis = createWmRedisClient(url);
        try {
          redisStreamId = await publishWorkflowCompletionMessage(redis, {
            type: body.type,
            tenantId: body.tenantId,
            instanceId: body.instanceId,
            stepId: body.stepId,
            shardId: body.shardId,
            correlationId,
            payloadJson: {
              ...mergedPayload,
              transitionSeq,
              source: 'workflow-manager-http-ingest',
            },
          });
        } finally {
          await redis.quit();
        }
      }
    }

    return NextResponse.json(
      {
        ok: true,
        instance: instanceOut ?? instance,
        transitionSeq,
        skippedDuplicate,
        redisStreamId,
        correlationId,
        advance,
        parallelMapJoin,
        stepFailure,
        stepRetry,
      },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Completion ingest failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}
