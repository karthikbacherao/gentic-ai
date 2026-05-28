/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kg/graph-reconstruct-service
 *
 * G3: rebuild tenant Redis graph from Supabase corpus + verification.
 */

import {
  resolveKnowledgeGraphConfig,
  verifyReconstructedGraph,
  type GraphReconstructVerification,
} from '@repo/lib/gentic/kg'
import { db } from '@/lib/db'
import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import { runIngestProcessorPipeline } from '@/lib/ingestion/ingest-processor-service'

export type ReconstructTenantGraphInput = {
  tenantId: string
  userId: string
  knowledgeCollectionId?: string | null
  force?: boolean
  clearGraph?: boolean
  verifyOnly?: boolean
}

export type ReconstructTenantGraphResult = {
  documentsProcessed: number
  pipelineRuns: number
  documentIds: string[]
  verification: GraphReconstructVerification & {
    nodesDeleted: number
    edgesDeleted: number
  }
  schemaVersion: string
}

/**
 * Clears tenant graph (optional), replays processors, and verifies counts/edges.
 */
export async function reconstructTenantGraph(
  input: ReconstructTenantGraphInput,
): Promise<ReconstructTenantGraphResult> {
  const client = db as any
  const repo = getKnowledgeGraphRepository()
  const { schema } = resolveKnowledgeGraphConfig(input.tenantId)

  let nodesDeleted = 0
  let edgesDeleted = 0
  if (input.clearGraph !== false && !input.verifyOnly) {
    const cleared = await repo.clearTenantGraph(input.tenantId)
    nodesDeleted = cleared.nodesDeleted
    edgesDeleted = cleared.edgesDeleted
  }

  const documents = await client.askbSourceDocument.findMany({
    where: {
      tenantId: input.tenantId,
      ...(input.knowledgeCollectionId
        ? { knowledgeCollectionId: input.knowledgeCollectionId }
        : {}),
    },
    include: {
      sourceChunks: { select: { id: true }, orderBy: { chunkIndex: `asc` } },
    },
    orderBy: { handedOffAt: `asc` },
  })

  let pipelineRuns = 0
  if (!input.verifyOnly) {
    for (const doc of documents) {
      await runIngestProcessorPipeline({
        tenantId: input.tenantId,
        userId: input.userId,
        sourceDocumentId: doc.id,
        force: input.force ?? true,
      })
      pipelineRuns += 1
    }
  }

  const sourceChunkCount = documents.reduce(
    (acc: number, doc: { sourceChunks: unknown[] }) =>
      acc + doc.sourceChunks.length,
    0,
  )

  const firstDoc = documents[0]
  const firstChunk = firstDoc?.sourceChunks[0]

  const minEdgeCount = documents.reduce(
    (acc: number, doc: { sourceChunks: unknown[] }) => {
      const chunks = doc.sourceChunks.length
      const derived = chunks
      const membership = chunks
      const next = chunks > 1 ? chunks - 1 : 0
      return acc + derived + membership + next
    },
    0,
  )

  const verificationCore = await verifyReconstructedGraph({
    tenantId: input.tenantId,
    repo,
    expected: {
      sourceDocumentCount: documents.length,
      sourceChunkCount,
      regionCount: documents.length,
      minEdgeCount,
    },
    sampleDocumentId: firstDoc?.id,
    sampleChunkId: firstChunk?.id,
  })

  return {
    documentsProcessed: documents.length,
    pipelineRuns,
    documentIds: documents.map((d: { id: string }) => d.id),
    schemaVersion: schema.version,
    verification: {
      ...verificationCore,
      nodesDeleted,
      edgesDeleted,
    },
  }
}

/**
 * WM step: clear Redis graph only (G3).
 */
export async function clearTenantGraphForReconstruct(input: {
  tenantId: string
}) {
  const repo = getKnowledgeGraphRepository()
  return repo.clearTenantGraph(input.tenantId)
}
