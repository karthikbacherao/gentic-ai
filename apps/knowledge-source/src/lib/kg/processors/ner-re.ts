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
  const relationshipCfg = schema.relationshipExtraction
  const entityGeneration = schema.nodeTypeGeneration.find(
    (n) => n.nodeType === `entity`,
  )
  const relationshipGeneration = schema.nodeTypeGeneration.find(
    (n) => n.nodeType === `relationship`,
  )
  let nodesUpserted = 0
  let edgesUpserted = 0
  let entitiesMinted = 0

  for (const chunk of chunks) {
    const chunkNodeId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      chunk.id,
    )
    const entities = extractHeuristicEntities(chunk.content, ner).slice(
      0,
      ner.maxEntitiesPerChunk,
    )
    const mintedEntityIds: string[] = []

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
          summary: entity.surface,
          attributes: {
            entityType: entity.entityType,
            extractionMode: entityGeneration?.extractionMode ?? ner.extractor,
            extractorProvider: ner.model.provider,
            extractorModelId: ner.model.modelId,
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
      mintedEntityIds.push(entityNodeId)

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

    if (relationshipCfg.enabled && mintedEntityIds.length > 1) {
      for (let i = 0; i < mintedEntityIds.length - 1; i += 1) {
        const fromNodeId = mintedEntityIds[i]
        const toNodeId = mintedEntityIds[i + 1]
        if (!fromNodeId || !toNodeId) continue
        const relType = relationshipCfg.allowedPredicates[0] ?? `related_to`
        const relEdge = mintKnowledgeEdge(document.tenantId, {
          id: stableKnowledgeId(
            document.tenantId,
            `relationship`,
            `${chunk.id}:${fromNodeId}:${toNodeId}:${relType}`,
          ),
          fromNodeId,
          toNodeId,
          relationType: relType,
          weight: relationshipCfg.minConfidence,
          sourceDocumentId: document.id,
        })
        await repo.upsertEdge(relEdge)
        edgesUpserted += 1
      }

      if (relationshipGeneration) {
        const relationshipNodeId = stableKnowledgeId(
          document.tenantId,
          `relationship_node`,
          `${chunk.id}:${mintedEntityIds.join(`:`)}`,
        )
        const relationshipNode = mintKnowledgeNode(document.tenantId, {
          id: relationshipNodeId,
          userId: document.userId,
          spaceName: schema.orgSpaceName,
          nodeType: `relationship`,
          content: {
            summary: `Extracted relationships from chunk ${chunk.chunkIndex}`,
            attributes: {
              extractionMode: relationshipGeneration.extractionMode,
              extractorProvider: relationshipCfg.model.provider,
              extractorModelId: relationshipCfg.model.modelId,
              minConfidence: relationshipCfg.minConfidence,
            },
          },
          tags: [`entity:relationship`],
          source: {
            type: `relationship_extraction`,
            refId: chunk.id,
            provenance: [`ingest:ner-re`],
          },
          sourceDocumentId: document.id,
          sourceChunkId: chunk.id,
          knowledgeCollectionId: document.knowledgeCollectionId,
        })
        await repo.upsertNode(relationshipNode)
        nodesUpserted += 1
      }
    }
  }

  return {
    nodesUpserted,
    edgesUpserted,
    entitiesMinted,
  }
}
