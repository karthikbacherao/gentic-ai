import { z } from 'zod';
import Redis from 'ioredis';
import {
  compiledAgentKnowledgeScopeSchema,
  compiledAgentTaskSchema,
  compiledParallelMapSchema,
} from './wm-dispatch-shared-schemas';
import { enrichHumanApprovalStepConfig } from './hitl-step-config';

/** Workers / executors consume this stream (WM spec §2.1, B7). */
export const WM_DISPATCH_STREAM_KEY = 'askable:wm:dispatch:v1';

/**
 * **B5.3 / WM §7.2** execution envelope on the control path (refs only; large payloads stay off this object).
 * `schemaVersion` **2** is written on the Redis envelope alongside these fields.
 */
export const workflowDispatchPayloadSchema = z.object({
  tenantId: z.string().min(1).max(256),
  /** WM durable instance id (internal). */
  instanceId: z.string().min(1).max(128),
  /** B5.3 — equals **`instanceId`** for this engine. */
  workflowInstanceId: z.string().min(1).max(128),
  correlationId: z.string().max(256).optional(),
  definitionKey: z.string().min(1).max(256),
  definitionVersion: z.string().min(1).max(128),
  stepId: z.string().min(1).max(128),
  stepOrder: z.number().int().nonnegative(),
  stepKind: z.enum(['sequential', 'parallelMap', 'human_approval']),
  parallelMap: compiledParallelMapSchema.optional(),
  /** B5.3 — idempotent work unit for this step activation (shard jobs may override). */
  taskId: z.string().min(1).max(256),
  /** B5.3 — accountable executor binding (Phase 1 system agent id). */
  executorAgentId: z.string().min(1).max(256),
  /** Instance owner when known (attribution / audit). */
  userId: z.string().max(256).optional(),
  workflowClass: z.enum(['SYSTEM', 'TENANT']),
  /** B5.3 — knowledge / connector ceiling for the step (Phase 1: tenant scope). */
  knowledgeSourceScope: z.object({
    tenantId: z.string().min(1).max(256),
    allowedCollections: z.array(z.string().max(256)).max(64).optional(),
  }),
  /** B5.3 — policy snapshot handles from the registered definition row. */
  policySnapshotRefs: z.array(z.string().max(512)).max(32),
  /**
   * **D1.2 / B5.3** — catalog **`agentId`** from **AgentsRegistry** (distinct from **`executorAgentId`** infra binding).
   * When set, **`task`** must be present; **agent-runtime** hydrates skills / model / system prompt from registries.
   */
  agentId: z.string().min(1).max(256).optional(),
  task: compiledAgentTaskSchema.optional(),
  stepConfig: z.record(z.string(), z.unknown()).optional(),
  /** Step-level collection ceiling; **`knowledgeSourceScope.tenantId`** remains authoritative for tenancy. */
  knowledgeScope: compiledAgentKnowledgeScopeSchema.optional(),
  /**
   * Present only for **`human_approval`** dispatches when HITL was just requested.
   * Carries the plaintext resume token so **`askable.hitl`** can build approve/deny links (Redis stream is tenant-scoped).
   */
  hitlResumeToken: z.string().min(16).max(512).optional(),
  hitlExpiresAt: z.string().max(64).optional(),
  /**
   * Snapshot of **`AskableWmInstance.inputPayloadJson`** at dispatch time so executors (e.g. agent-runtime)
   * can ground catalog agents on workflow start input without a separate WM fetch.
   */
  inputPayloadJson: z.record(z.string(), z.unknown()).optional(),
}).superRefine((p, ctx) => {
  if (p.inputPayloadJson !== undefined) {
    try {
      const n = JSON.stringify(p.inputPayloadJson).length;
      if (n > 120_000) {
        ctx.addIssue({
          code: 'custom',
          message: `inputPayloadJson serialised length ${n} exceeds 120000`,
          path: ['inputPayloadJson'],
        });
      }
    } catch {
      ctx.addIssue({
        code: 'custom',
        message: 'inputPayloadJson is not JSON-serialisable',
        path: ['inputPayloadJson'],
      });
    }
  }
  if (p.agentId !== undefined && p.agentId.length > 0 && p.task === undefined) {
    ctx.addIssue({
      code: 'custom',
      message: 'task is required when agentId is set on dispatch payload',
      path: ['task'],
    });
  }
  if (p.task !== undefined && (p.agentId === undefined || p.agentId.length === 0)) {
    ctx.addIssue({
      code: 'custom',
      message: 'agentId is required when task is set on dispatch payload',
      path: ['agentId'],
    });
  }
});

export type WorkflowDispatchPayload = z.infer<typeof workflowDispatchPayloadSchema>;

export type WorkflowDispatchEnvelope = WorkflowDispatchPayload & { schemaVersion: 2 };

export type BuildWorkflowStepDispatchPayloadInput = {
  tenantId: string;
  instanceId: string;
  correlationId?: string;
  definitionKey: string;
  definitionVersion: string;
  /** From **`AskableWmDefinition.policySnapshotHash`** (may be empty string). */
  policySnapshotHash: string;
  workflowClass: 'SYSTEM' | 'TENANT';
  userId?: string | null;
  stepId: string;
  stepOrder: number;
  stepKind: 'sequential' | 'parallelMap' | 'human_approval';
  parallelMap?: z.infer<typeof compiledParallelMapSchema>;
  /** Default **`${instanceId}:${stepId}`**; set for **`parallelMap`** shard work when introduced. */
  taskId?: string;
  executorAgentId?: string;
  allowedCollections?: string[];
  /** **D1.2** — registry agent id for this step (requires **`task`**). */
  agentId?: string;
  task?: z.infer<typeof compiledAgentTaskSchema>;
  stepConfig?: Record<string, unknown>;
  knowledgeScope?: z.infer<typeof compiledAgentKnowledgeScopeSchema>;
  hitlResumeToken?: string;
  hitlExpiresAt?: string;
  /** Instance start payload (same shape as **`POST /api/v1/instances`** **`inputPayloadJson`**). */
  inputPayloadJson?: Record<string, unknown> | null;
};

/** Normalises Prisma **`Json`** / API values onto a plain object for **`inputPayloadJson`** on dispatch. */
export function normalizeWmInstanceInputPayload(
  v: unknown,
): Record<string, unknown> | undefined {
  if (v === null || v === undefined) return undefined;
  if (typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
  return undefined;
}
export type WmCompiledStepDispatchSource = {
  agentId?: string;
  task?: z.infer<typeof compiledAgentTaskSchema>;
  stepConfig?: Record<string, unknown>;
  knowledgeScope?: z.infer<typeof compiledAgentKnowledgeScopeSchema>;
  title?: string;
};

/**
 * Maps **D1.2** fields from a persisted compiled step onto **`buildWorkflowStepDispatchPayload`** input.
 * No-op when the step has no **`agentId`** (legacy graphs).
 */
export function wmDispatchExtrasFromCompiledStep(
  step: WmCompiledStepDispatchSource & { kind?: 'sequential' | 'parallelMap' | 'human_approval' },
  opts?: { fallbackTexts?: string[] },
): Pick<BuildWorkflowStepDispatchPayloadInput, 'agentId' | 'task' | 'stepConfig' | 'knowledgeScope' | 'allowedCollections'> {
  const agentId =
    step.agentId ??
    (step.kind === 'human_approval' ? 'askable.hitl' : undefined);
  if (!agentId) return {};
  const task =
    step.task ??
    (step.kind === 'human_approval'
      ? {
          instructions:
            'Send HITL approval email to stepConfig.hitl.reviewers with approve/deny links. Do not resolve the step.',
        }
      : undefined);
  if (!task) return {};
  const stepConfig =
    step.kind === 'human_approval'
      ? enrichHumanApprovalStepConfig(
          { kind: 'human_approval', title: step.title, stepConfig: step.stepConfig, task: step.task },
          opts?.fallbackTexts,
        )
      : step.stepConfig;
  return {
    agentId,
    task,
    ...(stepConfig !== undefined ? { stepConfig } : {}),
    ...(step.knowledgeScope ? { knowledgeScope: step.knowledgeScope } : {}),
    ...(step.knowledgeScope?.allowedCollections?.length
      ? { allowedCollections: [...step.knowledgeScope.allowedCollections] }
      : {}),
  };
}

/**
 * Builds a validated **B5.3** dispatch payload for **`publishWorkflowDispatchMessage`**.
 */
export function buildWorkflowStepDispatchPayload(
  params: BuildWorkflowStepDispatchPayloadInput,
): WorkflowDispatchPayload {
  const workflowInstanceId = params.instanceId;
  const taskId = params.taskId ?? `${params.instanceId}:${params.stepId}`;
  const hash = params.policySnapshotHash.trim();
  const policySnapshotRefs =
    hash === '' ? (['wm:policy:empty:v1'] as const) : ([`wm:policySnapshotHash:${hash}`] as const);

  const allowedFromStep = params.knowledgeScope?.allowedCollections;
  const allowedCollections =
    allowedFromStep?.length || params.allowedCollections?.length
      ? [...(params.allowedCollections ?? []), ...(allowedFromStep ?? [])].filter(
          (c, i, a) => a.indexOf(c) === i,
        )
      : undefined;

  const inputPayloadJson = normalizeWmInstanceInputPayload(params.inputPayloadJson);

  return workflowDispatchPayloadSchema.parse({
    tenantId: params.tenantId,
    instanceId: params.instanceId,
    workflowInstanceId,
    correlationId: params.correlationId,
    definitionKey: params.definitionKey,
    definitionVersion: params.definitionVersion,
    stepId: params.stepId,
    stepOrder: params.stepOrder,
    stepKind: params.stepKind,
    parallelMap: params.parallelMap,
    taskId,
    executorAgentId: params.executorAgentId ?? 'gentic:wm:step-executor:v1',
    userId: params.userId ?? undefined,
    workflowClass: params.workflowClass,
    knowledgeSourceScope: {
      tenantId: params.tenantId,
      ...(allowedCollections?.length ? { allowedCollections } : {}),
    },
    policySnapshotRefs: [...policySnapshotRefs],
    ...(params.agentId ? { agentId: params.agentId } : {}),
    ...(params.task ? { task: params.task } : {}),
    ...(params.stepConfig !== undefined ? { stepConfig: params.stepConfig } : {}),
    ...(params.knowledgeScope ? { knowledgeScope: params.knowledgeScope } : {}),
    ...(params.hitlResumeToken ? { hitlResumeToken: params.hitlResumeToken } : {}),
    ...(params.hitlExpiresAt ? { hitlExpiresAt: params.hitlExpiresAt } : {}),
    ...(inputPayloadJson ? { inputPayloadJson } : {}),
  });
}

export async function publishWorkflowDispatchMessage(
  redis: Redis,
  raw: WorkflowDispatchPayload,
): Promise<string> {
  const msg = workflowDispatchPayloadSchema.parse(raw);
  const envelope: WorkflowDispatchEnvelope = { schemaVersion: 2, ...msg };
  const id = await redis.xadd(WM_DISPATCH_STREAM_KEY, '*', 'json', JSON.stringify(envelope));
  if (!id) throw new Error('WM_DISPATCH_XADD_EMPTY');
  return id;
}

/** Dedupe key for **`STEP_COMPLETED`** driven from dispatch stream id (stub tick, worker tick, HTTP worker). */
export function wmDispatchSequentialCompletionDedupeKey(redisStreamEntryId: string): string {
  return `wm-dispatch-seq:${redisStreamEntryId}`;
}

/**
 * Dedupe key for **dev synthetic** **`STEP_SHARD_COMPLETED`** rows tied to a **`parallelMap`** dispatch stream id.
 * Real crawlers should use their own keys (URLs, job ids); never enable synthetic mode in production crawl workflows.
 */
export function wmDispatchParallelMapSyntheticShardDedupeKey(
  dispatchStreamEntryId: string,
  shardId: string,
): string {
  return `wm-dispatch-pmap-synth:${dispatchStreamEntryId}:${shardId}`;
}
