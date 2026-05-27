/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processors/ner-re
 *
 * K2: knowledge.post.ner_re — heuristic entities + mentions edges.
 */

import {
  extractHeuristicEntities,
  mintKnowledgeEdge,
  mintKnowledgeNode,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'

/**
 * Extracts heuristic entities per chunk and links mentions edges.
 */
export async function runNerReProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const ner = schema.ner
  let nodesUpserted = 0
  let edgesUpserted = 0
  let entitiesMinted = 0

  for (const chunk of chunks) {
    const chunkNodeId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      chunk.id,
    )
    const entities = extractHeuristicEntities(chunk.content, ner)

    for (const entity of entities) {
      const entityNodeId = stableKnowledgeId(
        document.tenantId,
        `entity`,
        `${entity.entityType}:${entity.surface.toLowerCase()}`,
      )

      const entityNode = mintKnowledgeNode(document.tenantId, {
        id: entityNodeId,
        userId: document.userId,
        spaceName: schema.orgSpaceName,
        nodeType: `entity`,
        content: {
          text: entity.surface,
          attributes: {
            entityType: entity.entityType,
          },
        },
        tags: [`entity:${entity.entityType.toLowerCase()}`],
        source: {
          type: `ner_heuristic`,
          refId: chunk.id,
          provenance: [`ingest:ner-re`],
        },
        sourceDocumentId: document.id,
        sourceChunkId: chunk.id,
        knowledgeCollectionId: document.knowledgeCollectionId,
      })
      await repo.upsertNode(entityNode)
      nodesUpserted += 1
      entitiesMinted += 1

      const mentionEdge = mintKnowledgeEdge(document.tenantId, {
        id: stableKnowledgeId(
          document.tenantId,
          `mentions`,
          `${chunk.id}:${entityNodeId}`,
        ),
        fromNodeId: chunkNodeId,
        toNodeId: entityNodeId,
        relationType: `mentions`,
        weight: 0.8,
        sourceDocumentId: document.id,
      })
      await repo.upsertEdge(mentionEdge)
      edgesUpserted += 1
    }
  }

  return {
    nodesUpserted,
    edgesUpserted,
    entitiesMinted,
  }
}
