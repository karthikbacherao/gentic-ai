/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processors/tag
 *
 * K1: knowledge.post.tag — documentClass tag rules (G1).
 */

import {
  resolveTagRulesForDocumentClass,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'

function mergeTags(existing: string[], extra: string[]): string[] {
  const set = new Set(existing)
  for (const t of extra) {
    set.add(t)
  }
  return Array.from(set)
}

/**
 * Applies schema tag rules to projected document and chunk nodes.
 */
export async function runTagProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const rules = resolveTagRulesForDocumentClass(
    schema,
    document.documentClass,
  )

  let tagsApplied = 0
  let nodesUpserted = 0

  const docNodeId = stableKnowledgeId(
    document.tenantId,
    `source_document`,
    document.id,
  )
  const docNode = await repo.getNode(document.tenantId, docNodeId)
  if (docNode) {
    const next = {
      ...docNode,
      tags: mergeTags(docNode.tags, rules.documentTags),
      updatedAt: new Date().toISOString(),
    }
    await repo.upsertNode(next)
    tagsApplied += rules.documentTags.length
    nodesUpserted += 1
  }

  for (const chunk of chunks) {
    const chunkNodeId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      chunk.id,
    )
    const chunkNode = await repo.getNode(document.tenantId, chunkNodeId)
    if (!chunkNode) {
      continue
    }
    const next = {
      ...chunkNode,
      tags: mergeTags(chunkNode.tags, rules.chunkTags),
      updatedAt: new Date().toISOString(),
    }
    await repo.upsertNode(next)
    tagsApplied += rules.chunkTags.length
    nodesUpserted += 1
  }

  return {
    nodesUpserted,
    edgesUpserted: 0,
    tagsApplied,
  }
}
