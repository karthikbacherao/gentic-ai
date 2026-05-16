import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@repo/database/client';
import prisma from '@repo/database';
import {
  getFirstWorkflowStep,
  buildHumanApprovalHitlPayload,
  buildWorkflowStepDispatchPayload,
  wmDispatchExtrasFromCompiledStep,
  hitlNotifyFieldsFromStepConfig,
  normalizeWmInstanceInputPayload,
  wmHitlDispatchFallbackTexts,
} from '@repo/lib/gentic/wm';
import { assertCanMutate, assertCanRead, assertMutatingTenantIdAllowed } from '@/lib/api-auth';
import { getCorrelationId, getIdempotencyKey, requireTenantIdParam } from '@/lib/wm-http';
import { tryPublishOrchestratorWake } from '@/lib/wm-redis';
import { tryPublishStepDispatch } from '@/lib/wm-dispatch';
import { incrementWmHttpInstancesStarted, observeWorkflowInstanceStartDurationSeconds } from '@/lib/wm-metrics';
import { notifyHitlRequestedWebhook } from '@/lib/wm-hitl-notify';
import { assertSystemInstanceStartAllowed } from '@/lib/wm-system-class';
import { getWorkflowManagerRedisUrl } from '@/lib/env';
import { assertDispatchStreamBackpressureOk } from '@/lib/wm-completion-backpressure';

const postStartBody = z.object({
  tenantId: z.string().min(1).max(256),
  definitionKey: z.string().min(1).max(256),
  definitionVersion: z.string().min(1).max(128),
  userId: z.string().max(256).optional(),
  inputPayloadJson: z.record(z.unknown()).optional(),
  /** W12 — caller audit when starting **SYSTEM** definitions (required with WM system registration secret). */
  registrationSource: z.string().min(1).max(256).optional(),
  /** Body fallback if header omitted */
  correlationId: z.string().max(256).optional(),
  idempotencyKey: z.string().max(256).optional(),
});

export async function GET(request: NextRequest) {
  const auth = assertCanRead(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
  const { searchParams } = new URL(request.url);
  const tenantId = requireTenantIdParam(searchParams);
  if (!tenantId) {
    return NextResponse.json(
      { error: 'Missing tenantId query parameter', correlationId },
      { status: 400, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const tenantDenied = assertMutatingTenantIdAllowed(tenantId, correlationId);
  if (tenantDenied) return tenantDenied;

  const statusRaw = searchParams.get('status')?.trim();
  const definitionKey = searchParams.get('definitionKey')?.trim();
  const definitionVersion = searchParams.get('definitionVersion')?.trim();
  const take = Math.min(Number(searchParams.get('limit') ?? '50') || 50, 200);

  const allowedStatus = new Set<string>([
    'PENDING',
    'RUNNING',
    'COMPLETED',
    'FAILED',
    'INTERRUPTED',
    'COMPENSATING',
    'AWAITING_HUMAN',
    'PAUSED',
  ]);

  const where = {
    tenantId,
    ...(statusRaw && allowedStatus.has(statusRaw)
      ? {
          status: statusRaw as
            | 'PENDING'
            | 'RUNNING'
            | 'COMPLETED'
            | 'FAILED'
            | 'INTERRUPTED'
            | 'COMPENSATING'
            | 'AWAITING_HUMAN'
            | 'PAUSED',
        }
      : {}),
    ...(definitionKey ? { definitionKey } : {}),
    ...(definitionVersion ? { definitionVersion } : {}),
  };

  try {
    const instances = await prisma.askableWmInstance.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take,
    });
    return NextResponse.json(
      { instances, correlationId },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'List failed';
    return NextResponse.json(
      { error: msg, correlationId },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const parseCorrelation = getCorrelationId(request);

  let body: z.infer<typeof postStartBody>;
  try {
    body = postStartBody.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: 'Invalid body', correlationId: parseCorrelation },
      { status: 400, headers: { 'X-Correlation-Id': parseCorrelation } },
    );
  }

  const headerCorr = request.headers.get('x-correlation-id')?.trim();
  const effectiveCorrelation =
    (headerCorr && headerCorr.length > 0 ? headerCorr : undefined) ??
    body.correlationId?.trim() ??
    randomUUID();

  const headerIdem = getIdempotencyKey(request);
  const idempotencyKey = headerIdem ?? body.idempotencyKey?.trim();

  const tenantDenied = assertMutatingTenantIdAllowed(body.tenantId, effectiveCorrelation);
  if (tenantDenied) return tenantDenied;

  if (idempotencyKey) {
    const existing = await prisma.askableWmInstance.findFirst({
      where: { tenantId: body.tenantId, idempotencyKey },
    });
    if (existing) {
      return NextResponse.json(
        {
          instance: existing,
          deduped: true,
          correlationId: effectiveCorrelation,
        },
        { status: 200, headers: { 'X-Correlation-Id': effectiveCorrelation } },
      );
    }
  }

  const definition = await prisma.askableWmDefinition.findUnique({
    where: {
      askable_wm_def_tenant_key_version: {
        tenantId: body.tenantId,
        definitionKey: body.definitionKey,
        definitionVersion: body.definitionVersion,
      },
    },
  });

  if (!definition) {
    return NextResponse.json(
      {
        error: 'Definition not found for tenantId + definitionKey + definitionVersion',
        correlationId: effectiveCorrelation,
      },
      { status: 404, headers: { 'X-Correlation-Id': effectiveCorrelation } },
    );
  }

  const systemStartGate = assertSystemInstanceStartAllowed(
    request,
    definition.workflowClass,
    body.registrationSource,
    effectiveCorrelation,
  );
  if (systemStartGate) return systemStartGate;

  const firstStep = getFirstWorkflowStep(definition.compiledGraphJson);

  const redisUrl = getWorkflowManagerRedisUrl();
  if (firstStep && redisUrl) {
    const dispatchSat = await assertDispatchStreamBackpressureOk(redisUrl, effectiveCorrelation);
    if (dispatchSat) return dispatchSat;
  }

  const instanceStartT0 = performance.now();
  try {
    let hitlStart: { stepId: string; resumeToken: string; expiresAt?: string } | undefined;
    let hitlNotifySha: string | undefined;
    let hitlNotifyExpires: string | undefined;

    const instance = await prisma.$transaction(async (tx) => {
      const inst = await tx.askableWmInstance.create({
        data: {
          tenantId: body.tenantId,
          userId: body.userId,
          definitionKey: body.definitionKey,
          definitionVersion: body.definitionVersion,
          correlationId: effectiveCorrelation,
          idempotencyKey: idempotencyKey ?? null,
          registrationSource: body.registrationSource?.trim() || null,
          inputPayloadJson:
            body.inputPayloadJson === undefined
              ? undefined
              : (body.inputPayloadJson as Prisma.InputJsonValue),
          status: firstStep
            ? firstStep.kind === 'human_approval'
              ? 'AWAITING_HUMAN'
              : 'RUNNING'
            : 'PENDING',
          currentStepId: firstStep ? firstStep.stepId : null,
        },
      });
      await tx.askableWmTransition.create({
        data: {
          instanceId: inst.id,
          seq: 0,
          type: 'INSTANCE_CREATED',
          actorType: 'system',
          payloadJson: {
            correlationId: effectiveCorrelation,
            ...(body.registrationSource?.trim()
              ? { registrationSource: body.registrationSource.trim() }
              : {}),
          },
        },
      });
      if (firstStep) {
        await tx.askableWmTransition.create({
          data: {
            instanceId: inst.id,
            seq: 1,
            type: 'STEP_ENQUEUED',
            stepId: firstStep.stepId,
            actorType: 'system',
            payloadJson: {
              correlationId: effectiveCorrelation,
              stepKind: firstStep.kind,
              parallelMap: firstStep.parallelMap ?? undefined,
            },
          },
        });
        if (firstStep.kind === 'human_approval') {
          const hitlPayload = buildHumanApprovalHitlPayload({
            correlationId: effectiveCorrelation,
            triggeredBy: 'INSTANCE_START',
            timeoutSeconds: firstStep.timeoutSeconds,
          });
          hitlStart = {
            stepId: firstStep.stepId,
            resumeToken: hitlPayload.plainResumeToken,
            expiresAt:
              typeof hitlPayload.payloadJson.hitlExpiresAt === 'string'
                ? hitlPayload.payloadJson.hitlExpiresAt
                : undefined,
          };
          hitlNotifySha =
            typeof hitlPayload.payloadJson.resumeTokenSha256 === 'string'
              ? hitlPayload.payloadJson.resumeTokenSha256
              : undefined;
          hitlNotifyExpires =
            typeof hitlPayload.payloadJson.hitlExpiresAt === 'string'
              ? hitlPayload.payloadJson.hitlExpiresAt
              : undefined;
          await tx.askableWmTransition.create({
            data: {
              instanceId: inst.id,
              seq: 2,
              type: 'HITL_REQUESTED',
              stepId: firstStep.stepId,
              actorType: 'system',
              payloadJson: hitlPayload.payloadJson as Prisma.InputJsonValue,
            },
          });
        }
      }
      return inst;
    });

    const redisWake = await tryPublishOrchestratorWake({
      tenantId: instance.tenantId,
      instanceId: instance.id,
      correlationId: effectiveCorrelation,
    });

    let redisDispatch: { published: boolean; streamId?: string; error?: string } | undefined;
    if (firstStep) {
      const instInput = normalizeWmInstanceInputPayload(instance.inputPayloadJson);
      const hitlFallbackTexts =
        firstStep.kind === 'human_approval'
          ? wmHitlDispatchFallbackTexts({
              sourceMarkdown: definition.sourceMarkdown,
              stepTitle: firstStep.title,
              inputPayloadJson: instInput,
            })
          : [];
      redisDispatch = await tryPublishStepDispatch(
        buildWorkflowStepDispatchPayload({
          tenantId: instance.tenantId,
          instanceId: instance.id,
          correlationId: effectiveCorrelation,
          definitionKey: body.definitionKey,
          definitionVersion: body.definitionVersion,
          policySnapshotHash: definition.policySnapshotHash,
          workflowClass: definition.workflowClass,
          userId: instance.userId,
          stepId: firstStep.stepId,
          stepOrder: firstStep.order,
          stepKind: firstStep.kind,
          parallelMap: firstStep.parallelMap,
          ...wmDispatchExtrasFromCompiledStep(firstStep, {
            fallbackTexts: hitlFallbackTexts.length ? hitlFallbackTexts : undefined,
          }),
          ...(hitlStart
            ? {
                hitlResumeToken: hitlStart.resumeToken,
                hitlExpiresAt: hitlNotifyExpires,
              }
            : {}),
          ...(instInput ? { inputPayloadJson: instInput } : {}),
        }),
      );
    }

    if (hitlStart && hitlNotifySha && firstStep) {
      const notifyInstInput = normalizeWmInstanceInputPayload(instance.inputPayloadJson);
      const hitlNotifyFallbackTexts = wmHitlDispatchFallbackTexts({
        sourceMarkdown: definition.sourceMarkdown,
        stepTitle: firstStep.title,
        inputPayloadJson: notifyInstInput,
      });
      void notifyHitlRequestedWebhook({
        tenantId: instance.tenantId,
        instanceId: instance.id,
        stepId: hitlStart.stepId,
        definitionKey: body.definitionKey,
        definitionVersion: body.definitionVersion,
        correlationId: effectiveCorrelation,
        hitlExpiresAt: hitlNotifyExpires,
        resumeTokenSha256: hitlNotifySha,
        resumeToken: hitlStart.resumeToken,
        ...hitlNotifyFieldsFromStepConfig(firstStep.stepConfig, {
          fallbackTexts: hitlNotifyFallbackTexts.length ? hitlNotifyFallbackTexts : undefined,
        }),
      });
    }

    incrementWmHttpInstancesStarted();
    observeWorkflowInstanceStartDurationSeconds((performance.now() - instanceStartT0) / 1000);
    return NextResponse.json(
      {
        instance,
        deduped: false,
        correlationId: effectiveCorrelation,
        redisWake,
        firstStepEnqueued: firstStep
          ? { stepId: firstStep.stepId, kind: firstStep.kind }
          : null,
        redisDispatch,
        hitl: hitlStart,
      },
      { status: 201, headers: { 'X-Correlation-Id': effectiveCorrelation } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Start failed';
    return NextResponse.json(
      { error: msg, correlationId: effectiveCorrelation },
      { status: 400, headers: { 'X-Correlation-Id': effectiveCorrelation } },
    );
  }
}
