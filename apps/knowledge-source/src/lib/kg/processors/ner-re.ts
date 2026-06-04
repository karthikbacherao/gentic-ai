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
import { createUserContent } from '@google/genai'
import type {
  ProcessorContext,
  ProcessorResultSummary,
} from '@/lib/kg/processor-types'
import { createGoogleGenAIClient } from '@/lib/services/google-genai-client'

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
    const allowedEntityTypes = normalizeAllowedEntityTypes(ner.entityTypes)
    const llmExtraction = await extractEntitiesAndRelationsWithLlm({
      chunkText: chunk.content,
      nerModelId: ner.model.modelId,
      relationshipModelId: relationshipCfg.model.modelId,
      extractorMode: ner.extractor,
      maxEntitiesPerChunk: ner.maxEntitiesPerChunk,
      minTokenLength: ner.minTokenLength,
      allowedEntityTypes,
      allowedPredicates: relationshipCfg.allowedPredicates,
    })
    const heuristicEntities = extractHeuristicEntities(chunk.content, ner).map((e) => ({
      surface: e.surface,
      entityType: e.entityType,
    }))
    const entities = sanitizeExtractedEntities(
      llmExtraction.entities.length > 0 ? llmExtraction.entities : heuristicEntities,
      {
        allowedEntityTypes,
        sourceText: chunk.content,
        minTokenLength: ner.minTokenLength,
        maxEntitiesPerChunk: ner.maxEntitiesPerChunk,
      },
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
      const entityBySurface = new Map<string, string>()
      for (let i = 0; i < entities.length; i += 1) {
        const e = entities[i]
        const id = mintedEntityIds[i]
        if (e && id) {
          entityBySurface.set(e.surface.trim().toLowerCase(), id)
        }
      }

      const relationships = llmExtraction.relationships.length > 0
        ? llmExtraction.relationships
        : buildSequentialRelationships(
            entities.map((e) => e.surface),
            relationshipCfg.allowedPredicates[0] ?? `related_to`,
          )

      for (const rel of relationships) {
        const fromNodeId = entityBySurface.get(rel.fromSurface.trim().toLowerCase())
        const toNodeId = entityBySurface.get(rel.toSurface.trim().toLowerCase())
        if (!fromNodeId || !toNodeId) continue
        const relType = rel.predicate || relationshipCfg.allowedPredicates[0] || `related_to`
        const confidence =
          typeof rel.confidence === `number`
            ? Math.max(0, Math.min(1, rel.confidence))
            : relationshipCfg.minConfidence
        const relEdge = mintKnowledgeEdge(document.tenantId, {
          id: stableKnowledgeId(
            document.tenantId,
            `relationship`,
            `${chunk.id}:${fromNodeId}:${toNodeId}:${relType}:${confidence}`,
          ),
          fromNodeId,
          toNodeId,
          relationType: relType,
          weight: confidence,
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
              llmApplied: llmExtraction.applied,
              llmError: llmExtraction.error ?? null,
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

type LlmEntity = { surface: string; entityType: string }
type LlmRelationship = {
  fromSurface: string
  toSurface: string
  predicate: string
  confidence?: number
}

function normalizeAllowedEntityTypes(entityTypes: string[]): string[] {
  const normalized = entityTypes
    .map((t) => t.trim().toUpperCase())
    .filter((t) => t.length > 0)
  return normalized.length > 0 ? [...new Set(normalized)] : [`ORG`, `PERSON`, `PRODUCT`, `EMAIL`]
}

/** Maps LLM aliases to schema entity types; returns null when not allowed. */
export function resolveAllowedEntityType(
  raw: string,
  allowedEntityTypes: string[],
): string | null {
  const upper = raw.trim().toUpperCase()
  if (!upper) return null
  if (allowedEntityTypes.includes(upper)) return upper
  const aliases: Record<string, string> = {
    ORGANIZATION: `ORG`,
    ORGANISATION: `ORG`,
    COMPANY: `ORG`,
    CORPORATION: `ORG`,
    PRODUCT_NAME: `PRODUCT`,
    SERVICE: `PRODUCT`,
    PERSON_NAME: `PERSON`,
    INDIVIDUAL: `PERSON`,
    HUMAN: `PERSON`,
    EMAIL_ADDRESS: `EMAIL`,
    MAIL: `EMAIL`,
  }
  const mapped = aliases[upper]
  return mapped && allowedEntityTypes.includes(mapped) ? mapped : null
}

/** Keeps only schema-defined entity types with verbatim surfaces from source text. */
export function sanitizeExtractedEntities(
  entities: LlmEntity[],
  input: {
    allowedEntityTypes: string[]
    sourceText: string
    minTokenLength: number
    maxEntitiesPerChunk: number
  },
): LlmEntity[] {
  const source = input.sourceText
  const sourceLower = source.toLowerCase()
  const seen = new Set<string>()
  const kept: LlmEntity[] = []

  for (const entity of entities) {
    const surface = entity.surface.trim()
    const entityType = resolveAllowedEntityType(entity.entityType, input.allowedEntityTypes)
    if (!entityType || surface.length < input.minTokenLength) continue
    if (!sourceLower.includes(surface.toLowerCase())) continue

    const key = `${entityType}:${surface.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    kept.push({ surface, entityType })
    if (kept.length >= input.maxEntitiesPerChunk) break
  }

  return kept
}

function entityTypeDefinitions(allowedEntityTypes: string[]): string {
  const defs: Record<string, string> = {
    ORG: `ORG — legal or trade names of companies, institutions, or agencies (e.g. "Acme Corp"). Not job titles, personas, or marketing slogans.`,
    PERSON: `PERSON — names of individual people (e.g. "Jane Doe"). Use full name when present; not job titles, team names, or fictional marketing personas.`,
    PRODUCT: `PRODUCT — official product, SKU, or named service offering (e.g. "Sales Cloud"). Not generic CTAs, audits, demos, or feature blurbs unless that exact string is the product name in the text.`,
    EMAIL: `EMAIL — email addresses only.`,
  }
  return allowedEntityTypes.map((t) => `- ${defs[t] ?? `${t} — only when clearly matching this type in the text.`}`).join(`\n`)
}

async function extractEntitiesAndRelationsWithLlm(input: {
  chunkText: string
  nerModelId?: string
  relationshipModelId?: string
  extractorMode: `llm` | `heuristic` | `hybrid`
  maxEntitiesPerChunk: number
  minTokenLength: number
  allowedEntityTypes: string[]
  allowedPredicates: string[]
}): Promise<{
  entities: LlmEntity[]
  relationships: LlmRelationship[]
  applied: boolean
  error?: string
}> {
  if (input.extractorMode === `heuristic`) {
    return { entities: [], relationships: [], applied: false }
  }
  const modelId =
    input.nerModelId?.trim() ||
    input.relationshipModelId?.trim() ||
    process.env.KNOWLEDGE_EXTRACT_MODEL?.trim()
  if (!modelId) {
    return { entities: [], relationships: [], applied: false, error: `model_missing` }
  }
  const source = input.chunkText.trim().slice(0, 10_000)
  if (!source) {
    return { entities: [], relationships: [], applied: false }
  }

  const allowedTypes = input.allowedEntityTypes.join(`, `)
  const prompt =
    `Extract named entities and relationships from the text for a knowledge graph.\n` +
    `Return ONLY JSON with shape:\n` +
    `{"entities":[{"surface":"...","entityType":"..."}],` +
    `"relationships":[{"fromSurface":"...","toSurface":"...","predicate":"...","confidence":0.0}]}\n\n` +
    `Allowed entityType values (use ONLY these — no other types such as PERSON, LOCATION, CONCEPT, FEATURE, or "entity"):\n` +
    `${entityTypeDefinitions(input.allowedEntityTypes)}\n\n` +
    `Rules:\n` +
    `- entityType MUST be one of: ${allowedTypes}\n` +
    `- surface MUST be an exact verbatim substring copied from TEXT (same spelling and casing)\n` +
    `- Do NOT extract marketing taglines, section headings, CTAs, value props, or generic phrases (e.g. "Free Revenue Leak Audit", "Talking Sales Expert") unless they are clearly an ORG, PERSON, or official PRODUCT name in the text\n` +
    `- If nothing qualifies, return "entities": []\n` +
    `- Max entities: ${input.maxEntitiesPerChunk}; min surface length: ${input.minTokenLength} characters\n` +
    `- relationships: only between entities you listed; fromSurface/toSurface must match entity surfaces exactly; predicates prefer: ${input.allowedPredicates.join(`, `)}\n\n` +
    `TEXT:\n${source}`

  try {
    const ai = createGoogleGenAIClient()
    const response = await ai.models.generateContent({
      model: modelId,
      contents: createUserContent([prompt]),
      config: { maxOutputTokens: 2048, temperature: 0 },
    })
    const raw = response.text?.trim()
    if (!raw) {
      return { entities: [], relationships: [], applied: false, error: `empty_response` }
    }
    const parsed = JSON.parse(stripJsonFence(raw)) as {
      entities?: Array<{ surface?: unknown; entityType?: unknown }>
      relationships?: Array<{
        fromSurface?: unknown
        toSurface?: unknown
        predicate?: unknown
        confidence?: unknown
      }>
    }

    const rawEntities: LlmEntity[] = Array.isArray(parsed.entities)
      ? parsed.entities
          .map((e) => ({
            surface: typeof e?.surface === `string` ? e.surface.trim() : ``,
            entityType: typeof e?.entityType === `string` ? e.entityType.trim() : ``,
          }))
          .filter((e) => e.surface.length > 0)
      : []
    const entities = sanitizeExtractedEntities(rawEntities, {
      allowedEntityTypes: input.allowedEntityTypes,
      sourceText: source,
      minTokenLength: input.minTokenLength,
      maxEntitiesPerChunk: input.maxEntitiesPerChunk,
    })
    const relationships: LlmRelationship[] = Array.isArray(parsed.relationships)
      ? parsed.relationships
          .map((r) => ({
            fromSurface: typeof r?.fromSurface === `string` ? r.fromSurface.trim() : ``,
            toSurface: typeof r?.toSurface === `string` ? r.toSurface.trim() : ``,
            predicate: typeof r?.predicate === `string` ? r.predicate.trim() : `related_to`,
            confidence:
              typeof r?.confidence === `number` && Number.isFinite(r.confidence)
                ? r.confidence
                : undefined,
          }))
          .filter((r) => r.fromSurface && r.toSurface)
      : []
    return { entities, relationships, applied: true }
  } catch (error) {
    return {
      entities: [],
      relationships: [],
      applied: false,
      error: error instanceof Error ? error.message : String(error),
    }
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

function buildSequentialRelationships(
  surfaces: string[],
  predicate: string,
): LlmRelationship[] {
  const rows: LlmRelationship[] = []
  for (let i = 0; i < surfaces.length - 1; i += 1) {
    const fromSurface = surfaces[i]
    const toSurface = surfaces[i + 1]
    if (!fromSurface || !toSurface) continue
    rows.push({
      fromSurface,
      toSurface,
      predicate,
      confidence: 0.62,
    })
  }
  return rows
}
