/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/ingest-processor-service
 *
 * I9 post-ingest processors (K1–K4) with idempotent run records.
 */

import { resolveKnowledgeGraphConfig } from '@repo/lib/gentic/kg'
import { db } from '@/lib/db'
import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import type { ProcessorResultSummary } from '@/lib/kg/processor-types'
import { runGraphProjectProcessor } from '@/lib/kg/processors/graph-project'
import { runLinkInferenceProcessor } from '@/lib/kg/processors/link-inference'
import { runNerReProcessor } from '@/lib/kg/processors/ner-re'
import { runRegionsProcessor } from '@/lib/kg/processors/regions'
import { runQualityGateProcessor } from '@/lib/kg/processors/quality-gate'
import { runTagProcessor } from '@/lib/kg/processors/tag'
import {
  PROCESSOR_RUN_ORDER,
  normalizeProcessorKey,
  type IngestProcessorKey,
} from '@/lib/ingestion/ingest-processor-keys'
import type {
  runIngestProcessorPipelineSchema,
  runIngestProcessorSchema,
} from '@/lib/ingestion/ingest-processor-schema'
import type { z } from 'zod'

export type RunIngestProcessorInput = z.infer<typeof runIngestProcessorSchema>
export type RunIngestProcessorPipelineInput = z.infer<
  typeof runIngestProcessorPipelineSchema
>

type ProcessorRunRecord = {
  processorKey: string
  status: string
  resultSummary: ProcessorResultSummary | null
  reused: boolean
}

const PROCESSOR_HANDLERS: Record<
  IngestProcessorKey,
  (ctx: Awaited<ReturnType<typeof buildProcessorContext>>) => Promise<ProcessorResultSummary>
> = {
  'graph-project': runGraphProjectProcessor,
  tag: runTagProcessor,
  'ner-re': runNerReProcessor,
  regions: runRegionsProcessor,
  'link-inference': runLinkInferenceProcessor,
  'quality-gate': runQualityGateProcessor,
}

/**
 * Runs one post-ingest processor for a source document.
 */
export async function runIngestProcessor(
  input: RunIngestProcessorInput,
): Promise<ProcessorRunRecord & { processorKey: IngestProcessorKey }> {

  const processorKey = normalizeProcessorKey(String(input.processorKey))
  if (!processorKey) {
    throw new Error(`Unknown processor key: ${input.processorKey}`)
  }

  const client = db as any
  const document = await client.askbSourceDocument.findFirst({
    where: {
      id: input.sourceDocumentId,
      tenantId: input.tenantId,
    },
    include: {
      sourceChunks: { orderBy: { chunkIndex: `asc` } },
    },
  })

  if (!document) {
    throw new Error(
      `Source document not found: ${input.sourceDocumentId}`,
    )
  }

  if (!input.force) {
    const existing = await client.askbIngestProcessorRun.findUnique({
      where: {
        askb_ingest_processor_run_doc_key: {
          sourceDocumentId: document.id,
          processorKey,
        },
      },
    })
    if (existing?.status === `completed`) {
      return {
        processorKey,
        status: existing.status,
        resultSummary: existing.resultSummary as ProcessorResultSummary | null,
        reused: true,
      }
    }
  }

  const ctx = buildProcessorContext(document, input.tenantId)
  const handler = PROCESSOR_HANDLERS[processorKey]
  const resultSummary = await handler(ctx)

  await client.askbIngestProcessorRun.upsert({
    where: {
      askb_ingest_processor_run_doc_key: {
        sourceDocumentId: document.id,
        processorKey,
      },
    },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      sourceDocumentId: document.id,
      processorKey,
      status: `completed`,
      resultSummary,
      completedAt: new Date(),
    },
    update: {
      status: `completed`,
      resultSummary,
      completedAt: new Date(),
      userId: input.userId,
    },
  })

  return {
    processorKey,
    status: `completed`,
    resultSummary,
    reused: false,
  }
}

/**
 * Runs all I9 processors in dependency order.
 */
export async function runIngestProcessorPipeline(
  input: RunIngestProcessorPipelineInput,
): Promise<{ runs: ProcessorRunRecord[] }> {

  const runs: ProcessorRunRecord[] = []

  for (const processorKey of PROCESSOR_RUN_ORDER) {
    const run = await runIngestProcessor({
      tenantId: input.tenantId,
      userId: input.userId,
      sourceDocumentId: input.sourceDocumentId,
      processorKey,
      force: input.force,
    })
    runs.push(run)
  }

  return { runs }
}

function buildProcessorContext(
  document: {
    id: string
    tenantId: string
    userId: string
    knowledgeCollectionId: string | null
    documentClass: string
    fileName: string
    contentHash: string
    artifactVersion: number
    ingestArtifactId: string
    ingestTransformId: string
    sourceChunks: Array<{
      id: string
      chunkIndex: number
      content: string
      embedding: number[]
      tokenEstimate: number | null
    }>
  },
  tenantId: string,
) {
  const { schema } = resolveKnowledgeGraphConfig(tenantId)
  return {
    repo: getKnowledgeGraphRepository(),
    schema,
    document: {
      id: document.id,
      tenantId: document.tenantId,
      userId: document.userId,
      knowledgeCollectionId: document.knowledgeCollectionId,
      documentClass: document.documentClass,
      fileName: document.fileName,
      contentHash: document.contentHash,
      artifactVersion: document.artifactVersion,
      ingestArtifactId: document.ingestArtifactId,
      ingestTransformId: document.ingestTransformId,
    },
    chunks: document.sourceChunks.map((c) => ({
      id: c.id,
      chunkIndex: c.chunkIndex,
      content: c.content,
      embedding: c.embedding,
      tokenEstimate: c.tokenEstimate,
    })),
  }
}
