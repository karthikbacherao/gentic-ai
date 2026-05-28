/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/retrieval/hybrid-retrieval-service
 *
 * G4 + G5: classified profile + hybrid retrieval.
 */

import {
  resolveKnowledgeGraphConfig,
  runHybridKnowledgeRetrieval,
  stableKnowledgeId,
  type KgActivationProfile,
  type QueryProfileResolution,
} from '@repo/lib/gentic/kg'
import { getKnowledgeGraphRepository } from '@/lib/kg/kg-repository'
import {
  buildKnowledgeQueryPlan,
  type BuildKnowledgeQueryPlanInput,
} from '@/lib/retrieval/query-plan-service'

export type VectorChunkCandidate = {
  id: string
  sourceDocumentId: string
  score: number
}

export type HybridRetrievalServiceInput = BuildKnowledgeQueryPlanInput & {
  userId: string
  knowledgeCollectionId?: string | null
  vectorCandidates: VectorChunkCandidate[]
  queryEmbedding: number[]
  /** When set, skips G5 replanning and uses this profile directly. */
  queryPlan?: QueryProfileResolution & { schemaVersion: string }
}

/**
 * Runs hybrid retrieval with G5-resolved activation profile.
 */
export async function runHybridRetrievalForChunks(
  input: HybridRetrievalServiceInput,
) {
  const plan =
    input.queryPlan ??
    buildKnowledgeQueryPlan({
      tenantId: input.tenantId,
      query: input.query,
      role: input.role,
      agentId: input.agentId,
      context: input.context,
      profileOverrides: input.profileOverrides,
      explicitProfileId: input.explicitProfileId,
    })

  const { schema } = resolveKnowledgeGraphConfig(input.tenantId)
  const profile = plan.profile

  const vectorSeeds = input.vectorCandidates.map((c) => ({
    sourceChunkId: c.id,
    sourceDocumentId: c.sourceDocumentId,
    score: c.score,
    graphNodeId: stableKnowledgeId(
      input.tenantId,
      `source_chunk`,
      c.id,
    ),
  }))

  const repo = getKnowledgeGraphRepository()
  const hybrid = await runHybridKnowledgeRetrieval(repo, {
    tenantId: input.tenantId,
    userId: input.userId,
    spaceName: schema.orgSpaceName,
    vectorSeeds,
    queryEmbedding: input.queryEmbedding,
    knowledgeCollectionId: input.knowledgeCollectionId,
    profile,
    regionNodeType: schema.regions.regionNodeType,
  })

  const scoreByChunkId = new Map(
    input.vectorCandidates.map((c) => [c.id, c.score]),
  )

  const rankedIds = hybrid.activatedChunkNodeIds.sort((a, b) => {
    const sa = scoreByChunkId.get(a) ?? 0
    const sb = scoreByChunkId.get(b) ?? 0
    return sb - sa
  })

  return {
    chunkIds: rankedIds,
    profile,
    queryPlan: plan,
    explainability: hybrid.explainability,
  }
}
