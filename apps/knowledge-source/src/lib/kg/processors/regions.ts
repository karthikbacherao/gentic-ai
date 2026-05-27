/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processors/regions
 *
 * K3: knowledge.post.regions — per-document region membership.
 */

import {
  mintKnowledgeEdge,
  mintKnowledgeNode,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'

/**
 * Assigns one knowledge region per source document (P1).
 */
export async function runRegionsProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const policy = schema.regions
  const regionId = stableKnowledgeId(
    document.tenantId,
    `region`,
    document.id,
  )

  const regionNode = mintKnowledgeNode(document.tenantId, {
    id: regionId,
    userId: document.userId,
    spaceName: schema.orgSpaceName,
    nodeType: policy.regionNodeType,
    content: {
      summary: `Region for ${document.fileName}`,
      attributes: {
        documentClass: document.documentClass,
        sourceDocumentId: document.id,
      },
    },
    tags: [`region:document`],
    source: {
      type: `region`,
      refId: document.id,
      provenance: [`ingest:regions`],
    },
    regionId,
    sourceDocumentId: document.id,
    knowledgeCollectionId: document.knowledgeCollectionId,
  })
  await repo.upsertNode(regionNode)

  let edgesUpserted = 0
  for (const chunk of chunks) {
    const chunkNodeId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      chunk.id,
    )
    const edge = mintKnowledgeEdge(document.tenantId, {
      id: stableKnowledgeId(
        document.tenantId,
        policy.membershipEdgeType,
        `${chunk.id}:${regionId}`,
      ),
      fromNodeId: chunkNodeId,
      toNodeId: regionId,
      relationType: policy.membershipEdgeType,
      weight: 1,
      sourceDocumentId: document.id,
    })
    await repo.upsertEdge(edge)
    edgesUpserted += 1

    const chunkNode = await repo.getNode(document.tenantId, chunkNodeId)
    if (chunkNode) {
      await repo.upsertNode({
        ...chunkNode,
        regionId,
        updatedAt: new Date().toISOString(),
      })
    }
  }

  return {
    nodesUpserted: 1,
    edgesUpserted,
    regionId,
  }
}
