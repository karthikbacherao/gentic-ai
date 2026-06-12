/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/wm/ingest-wm-step-service
 *
 * Executes one WM sequential step for knowledge ingest / post-ingest (I4b).
 */

import {
  discoverPagesForCrawlJob,
  fanOutPageIngestJobs,
} from '@/lib/ingestion/crawl-service'
import { preparePageJobArtifact } from '@/lib/ingestion/page-pipeline'
import {
  KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY,
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY,
  KNOWLEDGE_POST_NER_RE_DEFINITION_KEY,
  KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY,
  KNOWLEDGE_POST_REGIONS_DEFINITION_KEY,
  KNOWLEDGE_POST_TAG_DEFINITION_KEY,
  WM_KNOWLEDGE_INGEST_AGENT_ID,
} from '@repo/lib/gentic/wm'
import {
  clearTenantGraphForReconstruct,
  reconstructTenantGraph,
} from '@/lib/kg/graph-reconstruct-service'
import {
  refreshKnowledgePublication,
} from '@/lib/kaas/kaas-publication-service'
import { runIngestExtract } from '@/lib/ingestion/ingest-extract-service'
import { runIngestHandoff } from '@/lib/ingestion/ingest-handoff-service'
import { runIngestLoad } from '@/lib/ingestion/ingest-load-service'
import { runIngestProcessor } from '@/lib/ingestion/ingest-processor-service'
import { normalizeProcessorKey } from '@/lib/ingestion/ingest-processor-keys'
import { runIngestTransform } from '@/lib/ingestion/ingest-transform-service'
import { db } from '@/lib/db'
import { recordCrawlPageJobCompletion } from '@/lib/ingestion/crawl-progress'
import { updateIngestJobStatus } from '@/lib/ingestion/ingest-job-repository'
import {
  formatErrorChain,
  logWmStepFailure,
  logWmStepHeal,
  wmStepDispatchContext,
  type WmStepDispatchLogContext,
} from '@/lib/wm/ingest-wm-log'

export type WmKnowledgeStepInput = {
  tenantId: string
  userId?: string
  definitionKey: string
  stepId: string
  instanceId: string
  inputPayloadJson?: Record<string, unknown>
}

export type WmKnowledgeStepResult =
  | { ok: true; stepId: string; summary: Record<string, unknown> }
  | { ok: false; code: string; message: string }

type PayloadScope = {
  tenantId: string
  userId: string
  ingestJobId?: string
  ingestArtifactId?: string
  sourceDocumentId?: string
  ingestTransformId?: string
}

function parsePayload(
  dispatch: WmKnowledgeStepInput,
): PayloadScope | { error: string } {
  const p = dispatch.inputPayloadJson ?? {}
  const tenantId =
    (typeof p.tenantId === `string` && p.tenantId) || dispatch.tenantId
  const userId =
    (typeof p.userId === `string` && p.userId) ||
    dispatch.userId ||
    ``
  if (!tenantId || !userId) {
    return { error: `tenantId and userId are required in inputPayloadJson` }
  }

  return {
    tenantId,
    userId,
    ingestJobId:
      typeof p.ingestJobId === `string` ? p.ingestJobId : undefined,
    ingestArtifactId:
      typeof p.ingestArtifactId === `string` ? p.ingestArtifactId : undefined,
    sourceDocumentId:
      typeof p.sourceDocumentId === `string` ? p.sourceDocumentId : undefined,
    ingestTransformId:
      typeof p.ingestTransformId === `string` ? p.ingestTransformId : undefined,
  }
}

function readPayloadTransformId(payload: unknown): string | undefined {
  const record =
    payload && typeof payload === `object` && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {}
  if (typeof record.ingestTransformId === `string`) {
    return record.ingestTransformId
  }
  if (typeof record.transformId === `string`) {
    return record.transformId
  }
  return undefined
}

async function resolveOrCreateTransformForJob(
  scope: PayloadScope,
  logCtx: WmStepDispatchLogContext,
): Promise<string> {
  if (!scope.ingestJobId) {
    throw new Error(`ingestJobId required for load`)
  }

  const client = db as any

  if (scope.ingestTransformId) {
    const byScope = await client.askbIngestTransform.findFirst({
      where: {
        id: scope.ingestTransformId,
        tenantId: scope.tenantId,
      },
    })
    if (byScope) {
      return byScope.id
    }
  }

  const existing = await client.askbIngestTransform.findFirst({
    where: {
      tenantId: scope.tenantId,
      ingestJobId: scope.ingestJobId,
    },
    orderBy: { createdAt: `desc` },
  })
  if (existing) {
    return existing.id
  }

  const job = await client.askbIngestJob.findFirst({
    where: { id: scope.ingestJobId, tenantId: scope.tenantId },
    select: { ingestArtifactId: true, payload: true },
  })
  const payloadTransformId = readPayloadTransformId(job?.payload)
  if (payloadTransformId) {
    const byPayload = await client.askbIngestTransform.findFirst({
      where: {
        id: payloadTransformId,
        tenantId: scope.tenantId,
      },
    })
    if (byPayload) {
      return byPayload.id
    }
  }

  if (job?.ingestArtifactId) {
    const byArtifact = await client.askbIngestTransform.findFirst({
      where: {
        tenantId: scope.tenantId,
        ingestArtifactId: job.ingestArtifactId,
      },
      orderBy: { createdAt: `desc` },
    })
    if (byArtifact) {
      return byArtifact.id
    }
  }

  // WM may reach load after earlier extract/transform failures (e.g. prior 404 to run-step).
  logWmStepHeal(
    `transform missing before load; running inline transform (+ extract heal if needed)`,
    logCtx,
    {
      stepId: `load`,
      jobIngestArtifactId: job?.ingestArtifactId ?? null,
      scopeIngestArtifactId: scope.ingestArtifactId ?? null,
    },
  )
  const healed = await runTransformWithExtractHeal(scope, logCtx)
  await syncJobStage(scope, `transformed`, {
    stepId: `load`,
    ingestTransformId: healed.transform.id,
  })
  return healed.transform.id
}

function wmScopeLogContext(scope: PayloadScope): WmStepDispatchLogContext {
  return {
    tenantId: scope.tenantId,
    userId: scope.userId,
    definitionKey: ``,
    stepId: ``,
    instanceId: ``,
    ingestJobId: scope.ingestJobId,
    ingestArtifactId: scope.ingestArtifactId,
  }
}

async function runTransformWithExtractHeal(
  scope: PayloadScope,
  logCtx?: WmStepDispatchLogContext,
) {
  const ctx = logCtx ?? wmScopeLogContext(scope)
  try {
    return await runIngestTransform({
      tenantId: scope.tenantId,
      userId: scope.userId,
      ingestJobId: scope.ingestJobId,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ``
    if (!message.includes(`Ingest extraction not found`) || !scope.ingestJobId) {
      logWmStepFailure(`inline transform failed`, ctx, {
        code: `transform_failed`,
        message,
        error,
      })
      throw error
    }
    logWmStepHeal(
      `extraction missing before transform; running inline extract then transform`,
      ctx,
    )
    try {
      await runIngestExtract({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
        ingestArtifactId: scope.ingestArtifactId,
      })
    } catch (extractError) {
      logWmStepFailure(`inline extract heal failed`, ctx, {
        code: `extract_heal_failed`,
        message:
          extractError instanceof Error
            ? extractError.message
            : String(extractError),
        error: extractError,
      })
      throw extractError
    }
    try {
      return await runIngestTransform({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
      })
    } catch (transformError) {
      logWmStepFailure(`inline transform after extract heal failed`, ctx, {
        code: `transform_heal_failed`,
        message:
          transformError instanceof Error
            ? transformError.message
            : String(transformError),
        error: transformError,
      })
      throw transformError
    }
  }
}

async function syncJobStage(
  scope: PayloadScope,
  stage: string,
  extra?: Record<string, unknown>,
): Promise<void> {
  if (!scope.ingestJobId) {
    return
  }
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: scope.ingestJobId, tenantId: scope.tenantId },
  })
  if (!job) {
    return
  }
  const payload = {
    ...(typeof job.payload === `object` && job.payload ? job.payload : {}),
    stage,
    wmLastStep: extra?.stepId,
    ...extra,
  }
  const terminal = stage === `handed_off` || stage === `crawl_complete`
  await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      status: terminal ? `COMPLETED` : `RUNNING`,
      payload,
      startedAt: job.startedAt ?? new Date(),
      ...(terminal
        ? { completedAt: job.completedAt ?? new Date(), errorMessage: null }
        : {}),
    },
  })
}

/**
 * Runs one knowledge WM step invoked by agent-runtime.
 */
export async function runKnowledgeWmStep(
  dispatch: WmKnowledgeStepInput,
): Promise<WmKnowledgeStepResult> {
  const logCtx = wmStepDispatchContext(dispatch)
  const scope = parsePayload(dispatch)
  if (`error` in scope) {
    logWmStepFailure(`invalid_payload`, logCtx, {
      code: `invalid_payload`,
      message: scope.error,
    })
    return { ok: false, code: `invalid_payload`, message: scope.error }
  }

  const stepId = dispatch.stepId.trim()
  const stepLogCtx: WmStepDispatchLogContext = {
    ...logCtx,
    ingestJobId: scope.ingestJobId ?? logCtx.ingestJobId,
    ingestArtifactId: scope.ingestArtifactId ?? logCtx.ingestArtifactId,
  }

  try {
    if (dispatch.definitionKey === KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY) {
      return await runSiteCrawlStep(scope, stepId)
    }

    if (
      dispatch.definitionKey === KNOWLEDGE_INGEST_FILE_DEFINITION_KEY ||
      dispatch.definitionKey === KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY
    ) {
      return await runIngestPipelineStep(
        scope,
        stepId,
        dispatch.definitionKey,
        stepLogCtx,
      )
    }

    if (dispatch.definitionKey === KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY) {
      return await runPostProcessorStep(scope, `graph-project`, stepId)
    }

    if (dispatch.definitionKey === KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY) {
      return await runGraphReconstructStep(scope, stepId, dispatch.inputPayloadJson)
    }

    if (dispatch.definitionKey === KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY) {
      return await runQualityGateWmStep(scope, stepId, dispatch.inputPayloadJson)
    }

    const postMap: Record<string, string> = {
      [KNOWLEDGE_POST_TAG_DEFINITION_KEY]: `tag`,
      [KNOWLEDGE_POST_NER_RE_DEFINITION_KEY]: `ner-re`,
      [KNOWLEDGE_POST_REGIONS_DEFINITION_KEY]: `regions`,
      [KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY]: `link-inference`,
    }
    const processorKey = postMap[dispatch.definitionKey]
    if (processorKey) {
      return await runPostProcessorStep(scope, processorKey, stepId)
    }

    return {
      ok: false,
      code: `unknown_definition`,
      message: `Unsupported definitionKey ${dispatch.definitionKey}`,
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : `Step failed`
    const chain = formatErrorChain(error)
    logWmStepFailure(`step threw`, stepLogCtx, {
      code: `step_failed`,
      message,
      error,
    })
    if (chain !== message) {
      console.error(`[ingest-wm] step_failed cause chain: ${chain}`)
    }
    if (scope.ingestJobId) {
      await updateIngestJobStatus(scope.ingestJobId, scope.tenantId, {
        status: `FAILED`,
        errorMessage: message.slice(0, 2048),
      })
    }
    return {
      ok: false,
      code: `step_failed`,
      message,
    }
  }
}

async function runSiteCrawlStep(
  scope: PayloadScope,
  stepId: string,
): Promise<WmKnowledgeStepResult> {
  if (!scope.ingestJobId) {
    return {
      ok: false,
      code: `missing_job`,
      message: `ingestJobId required for site crawl`,
    }
  }

  switch (stepId) {
    case `discover_pages`: {
      const result = await discoverPagesForCrawlJob({
        tenantId: scope.tenantId,
        parentJobId: scope.ingestJobId,
      })
      return {
        ok: true,
        stepId,
        summary: {
          discoveredCount: result.discoveredCount,
        },
      }
    }
    case `fan_out_pages`: {
      const result = await fanOutPageIngestJobs({
        tenantId: scope.tenantId,
        parentJobId: scope.ingestJobId,
      })
      return {
        ok: true,
        stepId,
        summary: {
          pagesQueued: result.pagesQueued,
        },
      }
    }
    default:
      return {
        ok: false,
        code: `unknown_step`,
        message: `Unknown crawl step ${stepId}`,
      }
  }
}

async function runIngestPipelineStep(
  scope: PayloadScope,
  stepId: string,
  definitionKey: string,
  logCtx: WmStepDispatchLogContext,
): Promise<WmKnowledgeStepResult> {
  const pipelineLogCtx: WmStepDispatchLogContext = { ...logCtx, stepId }

  switch (stepId) {
    case `scrape`: {
      if (!scope.ingestJobId) {
        return {
          ok: false,
          code: `missing_job`,
          message: `ingestJobId required for scrape`,
        }
      }
      const prepared = await preparePageJobArtifact({
        tenantId: scope.tenantId,
        ingestJobId: scope.ingestJobId,
      })
      scope.ingestArtifactId = prepared.artifactId
      return {
        ok: true,
        stepId,
        summary: {
          ingestArtifactId: prepared.artifactId,
          reused: prepared.reused,
        },
      }
    }
    case `extract`: {
      if (
        definitionKey === KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY &&
        scope.ingestJobId &&
        !scope.ingestArtifactId
      ) {
        const prepared = await preparePageJobArtifact({
          tenantId: scope.tenantId,
          ingestJobId: scope.ingestJobId,
        })
        scope.ingestArtifactId = prepared.artifactId
      }
      const result = await runIngestExtract({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
        ingestArtifactId: scope.ingestArtifactId,
      })
      await syncJobStage(scope, `extracted`, {
        stepId,
        extractionId: result.extraction.id,
      })
      return {
        ok: true,
        stepId,
        summary: {
          extractionId: result.extraction.id,
          reused: result.reused ?? false,
        },
      }
    }
    case `transform`: {
      const result = await runIngestTransform({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
      })
      await syncJobStage(scope, `transformed`, {
        stepId,
        ingestTransformId: result.transform.id,
      })
      return {
        ok: true,
        stepId,
        summary: {
          ingestTransformId: result.transform.id,
          reused: result.reused ?? false,
        },
      }
    }
    case `load`: {
      const ingestTransformId = await resolveOrCreateTransformForJob(
        scope,
        pipelineLogCtx,
      )
      const result = await runIngestLoad({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
        ingestTransformId,
      })
      await syncJobStage(scope, `loaded`, { stepId, chunkCount: result.chunkCount })
      return {
        ok: true,
        stepId,
        summary: { chunkCount: result.chunkCount, reused: result.reused ?? false },
      }
    }
    case `handoff`: {
      const result = await runIngestHandoff({
        tenantId: scope.tenantId,
        userId: scope.userId,
        ingestJobId: scope.ingestJobId,
        enqueueWorkflows: true,
      })
      if (scope.ingestJobId) {
        await syncJobStage(scope, `handed_off`, {
          stepId,
          sourceDocumentId: result.sourceDocument.id,
        })
        await recordCrawlPageJobCompletion({
          tenantId: scope.tenantId,
          pageJobId: scope.ingestJobId,
        })
      }
      return {
        ok: true,
        stepId,
        summary: {
          sourceDocumentId: result.sourceDocument.id,
          chunkCount: result.sourceChunks.length,
          workflowEnqueue: result.workflowEnqueue,
        },
      }
    }
    default:
      return {
        ok: false,
        code: `unknown_step`,
        message: `Unknown ingest step ${stepId}`,
      }
  }
}

async function runPostProcessorStep(
  scope: PayloadScope,
  processorKey: string,
  stepId: string,
): Promise<WmKnowledgeStepResult> {
  const normalized = normalizeProcessorKey(processorKey)
  if (!normalized) {
    return {
      ok: false,
      code: `unknown_processor`,
      message: `Unknown processor ${processorKey}`,
    }
  }

  if (!scope.sourceDocumentId) {
    return {
      ok: false,
      code: `missing_source_document`,
      message: `sourceDocumentId is required for post-ingest steps`,
    }
  }

  const run = await runIngestProcessor({
    tenantId: scope.tenantId,
    userId: scope.userId,
    sourceDocumentId: scope.sourceDocumentId,
    processorKey: normalized,
  })

  return {
    ok: true,
    stepId,
    summary: {
      processorKey: normalized,
      status: run.status,
      reused: run.reused,
      resultSummary: run.resultSummary,
    },
  }
}

async function runQualityGateWmStep(
  scope: PayloadScope,
  stepId: string,
  payload?: Record<string, unknown>,
): Promise<WmKnowledgeStepResult> {
  if (stepId !== `evaluate`) {
    return {
      ok: false,
      code: `unknown_step`,
      message: `Unknown quality gate step ${stepId}`,
    }
  }

  if (!scope.sourceDocumentId) {
    return {
      ok: false,
      code: `missing_source_document`,
      message: `sourceDocumentId is required for quality gate`,
    }
  }

  const run = await runIngestProcessor({
    tenantId: scope.tenantId,
    userId: scope.userId,
    sourceDocumentId: scope.sourceDocumentId,
    processorKey: `quality-gate`,
  })

  const knowledgeCollectionId =
    typeof payload?.knowledgeCollectionId === `string`
      ? payload.knowledgeCollectionId
      : undefined

  let publicationSummary: Record<string, unknown> | undefined
  if (knowledgeCollectionId) {
    const refreshed = await refreshKnowledgePublication({
      tenantId: scope.tenantId,
      userId: scope.userId,
      knowledgeCollectionId,
      markPublished: true,
    })
    publicationSummary = {
      publicationBlocked: refreshed.publicationBlocked,
      shouldPublish: refreshed.shouldPublish,
    }
  }

  return {
    ok: true,
    stepId,
    summary: {
      processorKey: `quality-gate`,
      gatesPassed: run.resultSummary?.gatesPassed ?? false,
      gateFailures: run.resultSummary?.gateFailures ?? [],
      publicationSummary,
    },
  }
}

async function runGraphReconstructStep(
  scope: PayloadScope,
  stepId: string,
  payload?: Record<string, unknown>,
): Promise<WmKnowledgeStepResult> {
  const knowledgeCollectionId =
    typeof payload?.knowledgeCollectionId === `string`
      ? payload.knowledgeCollectionId
      : null

  switch (stepId) {
    case `clear_graph`: {
      const cleared = await clearTenantGraphForReconstruct({
        tenantId: scope.tenantId,
      })
      return {
        ok: true,
        stepId,
        summary: cleared,
      }
    }
    case `rebuild_documents`: {
      const result = await reconstructTenantGraph({
        tenantId: scope.tenantId,
        userId: scope.userId,
        knowledgeCollectionId,
        force: payload?.force === true,
        clearGraph: false,
      })
      return {
        ok: true,
        stepId,
        summary: {
          documentsProcessed: result.documentsProcessed,
          pipelineRuns: result.pipelineRuns,
          schemaVersion: result.schemaVersion,
        },
      }
    }
    case `verify_graph`: {
      const result = await reconstructTenantGraph({
        tenantId: scope.tenantId,
        userId: scope.userId,
        knowledgeCollectionId,
        verifyOnly: true,
        clearGraph: false,
      })
      if (!result.verification.passed) {
        return {
          ok: false,
          code: `verify_failed`,
          message: result.verification.mismatches.join(`; `) || `verify_failed`,
        }
      }
      return {
        ok: true,
        stepId,
        summary: {
          verification: result.verification,
          passed: true,
        },
      }
    }
    case `reconstruct`: {
      const result = await reconstructTenantGraph({
        tenantId: scope.tenantId,
        userId: scope.userId,
        knowledgeCollectionId,
        force: payload?.force === true,
        clearGraph: payload?.clearGraph !== false,
      })
      if (!result.verification.passed) {
        return {
          ok: false,
          code: `verify_failed`,
          message: result.verification.mismatches.join(`; `) || `verify_failed`,
        }
      }
      return {
        ok: true,
        stepId,
        summary: {
          documentsProcessed: result.documentsProcessed,
          verification: result.verification,
        },
      }
    }
    default:
      return {
        ok: false,
        code: `unknown_step`,
        message: `Unknown reconstruct step ${stepId}`,
      }
  }
}

export function isKnowledgeWmAgent(agentId: string | undefined): boolean {
  return agentId?.trim() === WM_KNOWLEDGE_INGEST_AGENT_ID
}
