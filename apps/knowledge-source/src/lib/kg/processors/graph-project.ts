/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/kg/processors/graph-project
 *
 * K0: knowledge.graph.project — project source_document + source_chunk nodes.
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

const MEM_EMBEDDING_ATTR = `memEmbedding`

/**
 * Projects corpus rows into the Redis KnowledgeGraph (G2).
 */
export async function runGraphProjectProcessor(
  ctx: ProcessorContext,
): Promise<ProcessorResultSummary> {
  const { repo, schema, document, chunks } = ctx
  const spaceName = schema.orgSpaceName
  let nodesUpserted = 0
  let edgesUpserted = 0

  const docNodeId = stableKnowledgeId(
    document.tenantId,
    `source_document`,
    document.id,
  )

  const docNode = mintKnowledgeNode(document.tenantId, {
    id: docNodeId,
    userId: document.userId,
    spaceName,
    nodeType: `source_document`,
    content: {
      text: document.fileName,
      summary: `${document.documentClass} v${document.artifactVersion}`,
      attributes: {
        contentHash: document.contentHash,
        ingestArtifactId: document.ingestArtifactId,
        ingestTransformId: document.ingestTransformId,
      },
    },
    tags: [],
    source: {
      type: `source_document`,
      refId: document.id,
      provenance: [`ingest:handoff`],
    },
    sourceDocumentId: document.id,
    knowledgeCollectionId: document.knowledgeCollectionId,
  })
  await repo.upsertNode(docNode)
  nodesUpserted += 1

  for (const chunk of chunks) {
    const chunkNodeId = stableKnowledgeId(
      document.tenantId,
      `source_chunk`,
      chunk.id,
    )

    const chunkNode = mintKnowledgeNode(document.tenantId, {
      id: chunkNodeId,
      userId: document.userId,
      spaceName,
      nodeType: `source_chunk`,
      content: {
        text: chunk.content.slice(0, 4000),
        attributes: {
          chunkIndex: chunk.chunkIndex,
          tokenEstimate: chunk.tokenEstimate,
          [MEM_EMBEDDING_ATTR]: chunk.embedding,
        },
      },
      tags: [],
      source: {
        type: `source_chunk`,
        refId: chunk.id,
        provenance: [`ingest:load`],
      },
      sourceDocumentId: document.id,
      sourceChunkId: chunk.id,
      knowledgeCollectionId: document.knowledgeCollectionId,
    })
    await repo.upsertNode(chunkNode)
    nodesUpserted += 1

    const edge = mintKnowledgeEdge(document.tenantId, {
      id: stableKnowledgeId(
        document.tenantId,
        `derived_from`,
        `${chunk.id}:${document.id}`,
      ),
      fromNodeId: chunkNodeId,
      toNodeId: docNodeId,
      relationType: `derived_from`,
      weight: 1,
      sourceDocumentId: document.id,
    })
    await repo.upsertEdge(edge)
    edgesUpserted += 1
  }

  const derivations = schema.derivations.filter(
    (d) => d.enabled && d.trigger === `onDocumentIngest`,
  )
  for (const derivation of derivations) {
    const outputNodeId = stableKnowledgeId(
      document.tenantId,
      derivation.outputNodeType,
      `${document.id}:${derivation.id}`,
    )
    const derivedSummary = await deriveSummaryWithLlm({
      outputNodeType: derivation.outputNodeType,
      chunks: chunks.map((c) => c.content),
      provider: derivation.executor.model?.provider,
      modelId: derivation.executor.model?.modelId,
      maxOutputTokens: derivation.executor.maxOutputTokens,
      fallback: buildDerivedSummary(
        derivation.outputNodeType,
        chunks.map((c) => c.content),
      ),
    })
    const derivedNode = mintKnowledgeNode(document.tenantId, {
      id: outputNodeId,
      userId: document.userId,
      spaceName,
      nodeType: derivation.outputNodeType,
      content: {
        summary: derivedSummary,
        attributes: {
          derivationId: derivation.id,
          trigger: derivation.trigger,
          executorType: derivation.executor.executorType,
          extractorProvider: derivation.executor.model?.provider ?? null,
          extractorModelId: derivation.executor.model?.modelId ?? null,
        },
      },
      tags: [`derived:${derivation.outputNodeType}`],
      source: {
        type: `derivation`,
        refId: document.id,
        provenance: [`ingest:graph-project:${derivation.id}`],
      },
      sourceDocumentId: document.id,
      knowledgeCollectionId: document.knowledgeCollectionId,
    })
    await repo.upsertNode(derivedNode)
    nodesUpserted += 1

    for (const link of derivation.links) {
      const targetNodeId =
        link.toNodeType === `source_chunk`
          ? stableKnowledgeId(document.tenantId, `source_chunk`, chunks[0]?.id ?? document.id)
          : link.toNodeType === `source_document`
            ? docNodeId
            : link.toNodeType === `knowledge_region`
              ? stableKnowledgeId(document.tenantId, `region`, document.id)
              : docNodeId
      const edge = mintKnowledgeEdge(document.tenantId, {
        id: stableKnowledgeId(
          document.tenantId,
          link.type,
          `${outputNodeId}:${targetNodeId}`,
        ),
        fromNodeId: outputNodeId,
        toNodeId: targetNodeId,
        relationType: link.type,
        weight: 1,
        sourceDocumentId: document.id,
      })
      await repo.upsertEdge(edge)
      edgesUpserted += 1
    }
  }

  return { nodesUpserted, edgesUpserted }
}

function buildDerivedSummary(nodeType: string, contents: string[]): string {
  const body = contents.join(` `).replace(/\s+/g, ` `).trim().slice(0, 1200)
  if (!body) return `${nodeType} derivation unavailable.`
  switch (nodeType) {
    case `summary`:
      return `Derived summary: ${body}`
    case `fact`:
      return `Derived facts candidate from source content: ${body}`
    case `insight`:
      return `Derived insight candidate: ${body}`
    case `community_summary`:
      return `Regional summary candidate: ${body}`
    default:
      return `Derived ${nodeType} content: ${body}`
  }
}

async function deriveSummaryWithLlm(input: {
  outputNodeType: string
  chunks: string[]
  provider?: string
  modelId?: string
  maxOutputTokens?: number
  fallback: string
}): Promise<string> {
  const provider = (input.provider ?? `google`).toLowerCase()
  const modelId = input.modelId?.trim() || process.env.KNOWLEDGE_EXTRACT_MODEL?.trim()
  if (provider !== `google` || !modelId) {
    return input.fallback
  }

  const joined = input.chunks
    .join(`\n\n`)
    .replace(/\s+/g, ` `)
    .trim()
    .slice(0, 12_000)
  if (!joined) {
    return input.fallback
  }

  const prompt =
    `Create a concise ${input.outputNodeType} from the source text.\n` +
    `Return ONLY JSON: {"summary":"..."} with plain text summary.\n` +
    `Keep it factual and avoid markdown.\n\n` +
    `SOURCE:\n${joined}`

  try {
    const ai = createGoogleGenAIClient()
    const response = await ai.models.generateContent({
      model: modelId,
      contents: createUserContent([prompt]),
      config: {
        maxOutputTokens: Math.min(input.maxOutputTokens ?? 1024, 2048),
        temperature: 0.2,
      },
    })
    const raw = response.text?.trim()
    if (!raw) {
      return input.fallback
    }
    const parsed = JSON.parse(stripJsonFence(raw)) as { summary?: unknown }
    if (typeof parsed.summary !== `string`) {
      return input.fallback
    }
    const summary = parsed.summary.trim()
    return summary.length > 0 ? summary.slice(0, 4000) : input.fallback
  } catch (error) {
    console.error(`KG derivation LLM summary failed`, {
      outputNodeType: input.outputNodeType,
      modelId,
      error: error instanceof Error ? error.message : String(error),
    })
    return input.fallback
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
