/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processors/link-inference
 *
 * K4: knowledge.post.link_inference — sequential chunk links (P1).
 */

import { mintKnowledgeEdge, stableKnowledgeId } from '@repo/lib/gentic/kg'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'

/**
 * Links adjacent chunks with next_chunk edges for traversal.
 */
export async function runLinkInferenceProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const policy = schema.linkInference

  if (!policy.sequentialChunkLinks || chunks.length < 2) {
    return {
      nodesUpserted: 0,
      edgesUpserted: 0,
      skipped: true,
      detail: `insufficient_chunks`,
    }
  }

  const sorted = [...chunks].sort((a, b) => a.chunkIndex - b.chunkIndex)
  let edgesUpserted = 0

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const from = sorted[i]!
    const to = sorted[i + 1]!
    const fromId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      from.id,
    )
    const toId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      to.id,
    )

    const edge = mintKnowledgeEdge(document.tenantId, {
      id: stableKnowledgeId(
        document.tenantId,
        policy.sequentialEdgeType,
        `${from.id}:${to.id}`,
      ),
      fromNodeId: fromId,
      toNodeId: toId,
      relationType: policy.sequentialEdgeType,
      weight: 0.9,
      sourceDocumentId: document.id,
    })
    await repo.upsertEdge(edge)
    edgesUpserted += 1
  }

  return {
    nodesUpserted: 0,
    edgesUpserted,
  }
}
