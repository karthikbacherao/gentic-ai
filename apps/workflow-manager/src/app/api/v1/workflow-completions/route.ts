import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import {
  assertMutatingTenantIdAllowed,
  assertWorkflowCompletionAuthorized,
  isWorkflowManagerBearerAuthorized,
} from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { publishWorkflowCompletionMessage, createWmRedisClient } from '@repo/lib/gentic/wm';
import { getWorkflowManagerRedisUrl, isWorkflowManagerApiAuthConfigured } from '@/lib/env';
import { assertCompletionStreamBackpressureOk } from '@/lib/wm-completion-backpressure';
import { notifyHitlIfAwaitingFromAdvance } from '@/lib/wm-hitl-notify';
import { appendCompletionAndUpdateInstance } from '@/lib/wm-apply-completion';
import { incrementWmHttpCompletionsAccepted, observeWorkflowCompletionAcceptedDurationSeconds } from '@/lib/wm-metrics';
import { advanceAfterStepCompleted } from '@/lib/wm-orchestrate';
import { maybeSatisfyParallelMapJoinAfterShard } from '@/lib/wm-parallel-join';
import { finalizeStepFailureAfterAppend } from '@/lib/wm-step-failure';
import { maybeRetryStepAfterFailedCompletion } from '@/lib/wm-step-retry';
import { finalizeHitlResolutionAfterAppend } from '@/lib/wm-hitl';
import { verifyHitlResumeTokenForStep } from '@/lib/wm-hitl-verify';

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
    /** For `HITL_RESOLVED`: operator decision (required when type is HITL_RESOLVED). */
    hitlApproved: z.boolean().optional(),
    /**
     * For `HITL_RESOLVED` without valid API Bearer: must match the **`resumeTokenSha256`** from `HITL_REQUESTED`
     * (plaintext token returned once on enqueue / instance start).
     */
    resumeToken: z.string().max(512).optional(),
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
    if (data.type === 'HITL_RESOLVED') {
      if (!data.stepId?.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: 'stepId is required when type is HITL_RESOLVED',
          path: ['stepId'],
        });
      }
      if (typeof data.hitlApproved !== 'boolean') {
        ctx.addIssue({
          code: 'custom',
          message: 'hitlApproved (boolean) is required when type is HITL_RESOLVED',
          path: ['hitlApproved'],
        });
      }
    }
  });

export async function POST(request: NextRequest) {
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

  const authGate = assertWorkflowCompletionAuthorized(request, {
    type: body.type,
    stepId: body.stepId,
    resumeToken: body.resumeToken,
  });
  if (authGate) {
    authGate.headers.set('X-Correlation-Id', correlationId);
    return authGate;
  }

  const tenantDenied = assertMutatingTenantIdAllowed(body.tenantId, correlationId);
  if (tenantDenied) {
    tenantDenied.headers.set('X-Correlation-Id', correlationId);
    return tenantDenied;
  }

  if (
    isWorkflowManagerApiAuthConfigured() &&
    !isWorkflowManagerBearerAuthorized(request) &&
    body.type === 'HITL_RESOLVED' &&
    body.stepId?.trim()
  ) {
    const v = await verifyHitlResumeTokenForStep({
      tenantId: body.tenantId,
      instanceId: body.instanceId,
      stepId: body.stepId.trim(),
      resumeToken: body.resumeToken?.trim() ?? '',
    });
    if (v !== 'match') {
      return NextResponse.json(
        { error: 'Invalid or missing resume token', correlationId },
        { status: 401, headers: { 'X-Correlation-Id': correlationId } },
      );
    }
  }

  const publishToRedis = body.publishToRedis !== false;
  const redisUrl = getWorkflowManagerRedisUrl();
  if (publishToRedis && redisUrl) {
    const saturated = await assertCompletionStreamBackpressureOk(redisUrl, correlationId);
    if (saturated) return saturated;
  }

  const completionIngestT0 = performance.now();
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
      ...(typeof body.hitlApproved === 'boolean' ? { approved: body.hitlApproved } : {}),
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
    let stepRetry: Awaited<ReturnType<typeof maybeRetryStepAfterFailedCompletion>> | undefined;
    let hitlResolve: Awaited<ReturnType<typeof finalizeHitlResolutionAfterAppend>> | undefined;

    const executionFailed =
      body.type === 'STEP_COMPLETED' &&
      Boolean(body.stepId?.trim()) &&
      (body.executionStatus === 'failed' ||
        body.executionStatus === 'retry' ||
        body.payloadJson?.['executionStatus'] === 'failed' ||
        body.payloadJson?.['executionStatus'] === 'retry');

    const hitlStepId = body.stepId?.trim() ?? '';
    const needsHitlFinalize =
      body.type === 'HITL_RESOLVED' &&
      hitlStepId.length > 0 &&
      typeof body.hitlApproved === 'boolean' &&
      (!skippedDuplicate ||
        (instance.status === 'AWAITING_HUMAN' && instance.currentStepId === hitlStepId));

    if (needsHitlFinalize) {
      hitlResolve = await finalizeHitlResolutionAfterAppend({
        tenantId: body.tenantId,
        instanceId: body.instanceId,
        stepId: hitlStepId,
        approved: body.hitlApproved,
        correlationId,
      });
      if (hitlResolve.action === 'approved') {
        notifyHitlIfAwaitingFromAdvance({
          tenantId: body.tenantId,
          instanceId: body.instanceId,
          definitionKey: instance.definitionKey,
          definitionVersion: instance.definitionVersion,
          correlationId,
          advance: hitlResolve.advance,
        });
      }
    }

    if (body.type === 'STEP_SHARD_COMPLETED' && body.stepId?.trim()) {
      parallelMapJoin = await maybeSatisfyParallelMapJoinAfterShard({
        tenantId: body.tenantId,
        instanceId: body.instanceId,
        stepId: body.stepId.trim(),
        correlationId,
      });
      if (parallelMapJoin.action === 'joined') {
        notifyHitlIfAwaitingFromAdvance({
          tenantId: body.tenantId,
          instanceId: body.instanceId,
          definitionKey: instance.definitionKey,
          definitionVersion: instance.definitionVersion,
          correlationId,
          advance: parallelMapJoin.advance,
        });
      }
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
        notifyHitlIfAwaitingFromAdvance({
          tenantId: body.tenantId,
          instanceId: body.instanceId,
          definitionKey: instance.definitionKey,
          definitionVersion: instance.definitionVersion,
          correlationId,
          advance,
        });
      }
    }

    const instanceOut = await prisma.askableWmInstance.findFirst({
      where: { id: body.instanceId, tenantId: body.tenantId },
    });
    let redisStreamId: string | undefined;
    if (publishToRedis && !skippedDuplicate) {
      if (redisUrl) {
        const redis = createWmRedisClient(redisUrl);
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

    if (!skippedDuplicate) {
      incrementWmHttpCompletionsAccepted();
      observeWorkflowCompletionAcceptedDurationSeconds((performance.now() - completionIngestT0) / 1000);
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
        hitlResolve,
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
