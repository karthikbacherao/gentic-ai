import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { publishWorkflowCompletionMessage, createWmRedisClient } from '@repo/lib/gentic/wm';
import { getWorkflowManagerRedisUrl } from '@/lib/env';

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

const postBody = z.object({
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
  /** If true (default), mirror the same envelope to Redis when WORKFLOW_MANAGER_REDIS_URL is set */
  publishToRedis: z.boolean().optional(),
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

    const { transitionSeq, instance } = await prisma.$transaction(async (tx) => {
      const agg = await tx.askableWmTransition.aggregate({
        where: { instanceId: body.instanceId },
        _max: { seq: true },
      });
      const nextSeq = (agg._max.seq ?? -1) + 1;

      await tx.askableWmTransition.create({
        data: {
          instanceId: body.instanceId,
          seq: nextSeq,
          type: body.type,
          stepId: body.stepId,
          shardId: body.shardId,
          payloadJson:
            body.payloadJson === undefined
              ? undefined
              : (body.payloadJson as Prisma.InputJsonValue),
          actorType: body.actorType,
          actorId: body.actorId,
        },
      });

      const data: Prisma.AskableWmInstanceUpdateInput = {};
      if (body.nextInstanceStatus) {
        data.status = body.nextInstanceStatus;
      }
      if (body.nextCurrentStepId !== undefined) {
        data.currentStepId = body.nextCurrentStepId;
      }

      const updated =
        Object.keys(data).length > 0
          ? await tx.askableWmInstance.update({
              where: { id: inst.id },
              data,
            })
          : inst;

      return { transitionSeq: nextSeq, instance: updated };
    });

    let redisStreamId: string | undefined;
    if (publishToRedis) {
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
              ...(body.payloadJson ?? {}),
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
      { ok: true, instance, transitionSeq, redisStreamId, correlationId },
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
