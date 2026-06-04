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
import { createUserContent } from '@google/genai'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'
import { createGoogleGenAIClient } from '@/lib/services/google-genai-client'

/**
 * Assigns one knowledge region per source document (P1).
 */
export async function runRegionsProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const policy = schema.regions
  const regionalSummaryText = await buildRegionalSummary(chunks, {
    extractor: policy.regionalSummary.extractor,
    provider: policy.regionalSummary.provider,
    modelId: policy.regionalSummary.modelId,
    maxOutputTokens: policy.regionalSummary.maxOutputTokens,
  })
  const regionalSummaryNodeId = stableKnowledgeId(
    document.tenantId,
    `community_summary`,
    document.id,
  )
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
        regionalSummaryNodeId,
        regionalSummary: regionalSummaryText,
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

  if (policy.regionalSummary.enabled) {
    const regionalSummaryNode = mintKnowledgeNode(document.tenantId, {
      id: regionalSummaryNodeId,
      userId: document.userId,
      spaceName: schema.orgSpaceName,
      nodeType: policy.regionalSummaryNodeType,
      content: {
        summary: regionalSummaryText,
        attributes: {
          regionId,
          extractionMode: policy.regionalSummary.extractor,
          extractorProvider: policy.regionalSummary.provider,
          extractorModelId: policy.regionalSummary.modelId,
          refreshPolicy: policy.regionalSummary.refreshPolicy,
        },
      },
      tags: [`region:summary`],
      source: {
        type: `region_summary`,
        refId: document.id,
        provenance: [`ingest:regions`],
      },
      regionId,
      sourceDocumentId: document.id,
      knowledgeCollectionId: document.knowledgeCollectionId,
    })
    await repo.upsertNode(regionalSummaryNode)
  }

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
    nodesUpserted: policy.regionalSummary.enabled ? 2 : 1,
    edgesUpserted,
    regionId,
  }
}

async function buildRegionalSummary(
  chunks: Array<{ content: string }>,
  llm: {
    extractor: `llm` | `heuristic` | `hybrid`
    provider: string
    modelId: string
    maxOutputTokens: number
  },
): Promise<string> {
  const joined = chunks
    .slice(0, 8)
    .map((c) => c.content.replace(/\s+/g, ` `).trim())
    .join(` `)
  if (!joined) {
    return `Region summary unavailable.`
  }
  const fallback = `This region covers the document's primary themes and entities. ${joined.slice(0, 900)}`
  if (llm.extractor === `heuristic` || llm.provider.toLowerCase() !== `google`) {
    return fallback
  }

  try {
    const ai = createGoogleGenAIClient()
    const response = await ai.models.generateContent({
      model: llm.modelId?.trim() || process.env.KNOWLEDGE_EXTRACT_MODEL?.trim() || `gemini-2.0-flash`,
      contents: createUserContent([
        `Summarize this knowledge region for dashboard display in 3-5 sentences.\n` +
          `Return ONLY JSON: {"summary":"..."} with no markdown.\n\n` +
          `TEXT:\n${joined.slice(0, 12_000)}`,
      ]),
      config: {
        maxOutputTokens: Math.min(llm.maxOutputTokens, 2048),
        temperature: 0.2,
      },
    })
    const raw = response.text?.trim()
    if (!raw) return fallback
    const parsed = JSON.parse(stripJsonFence(raw)) as { summary?: unknown }
    if (typeof parsed.summary !== `string`) return fallback
    const summary = parsed.summary.trim()
    return summary.length > 0 ? summary.slice(0, 4000) : fallback
  } catch (error) {
    console.error(`KG regional summary LLM failed`, {
      modelId: llm.modelId,
      error: error instanceof Error ? error.message : String(error),
    })
    return fallback
  }
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('```')) {
    return trimmed
  }
  return trimmed
    .replace(/^```(?:json)?\s*/i, ``)
    .replace(/\s*```$/, ``)
    .trim()
}
