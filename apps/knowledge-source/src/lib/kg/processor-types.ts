/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processor-types
 */

import type { KnowledgeGraphRepository } from '@repo/lib/gentic/kg'
import type { KnowledgeGraphSchemaConfig } from '@repo/lib/gentic/kg'

export type SourceDocumentRow = {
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
}

export type SourceChunkRow = {
  id: string
  chunkIndex: number
  content: string
  embedding: number[]
  tokenEstimate: number | null
}

export type ProcessorContext = {
  repo: KnowledgeGraphRepository
  schema: KnowledgeGraphSchemaConfig
  document: SourceDocumentRow
  chunks: SourceChunkRow[]
}

export type ProcessorResultSummary = {
  nodesUpserted: number
  edgesUpserted: number
  tagsApplied?: number
  entitiesMinted?: number
  regionId?: string
  skipped?: boolean
  detail?: string
  gatesPassed?: boolean
  gateFailures?: string[]
  gateChecks?: Array<{
    gateId: string
    passed: boolean
    message: string
  }>
}
