/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/services/google-genai-client
 *
 * Shared `@google/genai` client for Vertex and API-key modes.
 */

import { GoogleGenAI } from '@google/genai'
import { createQueryPerfTrace } from '@/lib/kaas/kaas-query-perf'

const VERTEX_TRUE = 'true'

export type GoogleGenAIEmbedConfig = {
  outputDimensionality?: number
}

export interface VertexEnvValidationResult {
  valid: boolean
  errors: string[]
}

export function isVertexAIModeEnabled(): boolean {
  return process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === VERTEX_TRUE
}

export function validateVertexEnv(): VertexEnvValidationResult {
  const errors: string[] = []

  if (!isVertexAIModeEnabled()) {
    errors.push('GOOGLE_GENAI_USE_VERTEXAI=true is required for Vertex AI mode')
  }

  if (!process.env.GOOGLE_CLOUD_PROJECT) {
    errors.push('GOOGLE_CLOUD_PROJECT is required for Vertex AI mode')
  }

  if (!process.env.GOOGLE_CLOUD_LOCATION) {
    errors.push('GOOGLE_CLOUD_LOCATION is required for Vertex AI mode')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

let cachedGoogleGenAIClient: GoogleGenAI | null = null

/** Clears the process-wide client cache (tests or env hot-reload). */
export function resetGoogleGenAIClientCache(): void {
  cachedGoogleGenAIClient = null
}

function buildGoogleGenAIClient(): GoogleGenAI {
  if (isVertexAIModeEnabled()) {
    const validation = validateVertexEnv()
    if (!validation.valid) {
      throw new Error(
        `Invalid Vertex AI Gemini configuration: ${validation.errors.join('; ')}`
      )
    }

    // In Vertex mode, SDK picks up ADC + project/location from env.
    return new GoogleGenAI({})
  }

  const apiKey = resolveGoogleApiKey()
  if (!apiKey) {
    throw new Error(
      'GOOGLE_AI_API_KEY (or GOOGLE_API_KEY / GEMINI_API_KEY) is required when GOOGLE_GENAI_USE_VERTEXAI is not enabled'
    )
  }

  return new GoogleGenAI({ apiKey })
}

/**
 * Returns a shared `GoogleGenAI` client for this process (lazy singleton).
 */
export function createGoogleGenAIClient(): GoogleGenAI {
  if (!cachedGoogleGenAIClient) {
    cachedGoogleGenAIClient = buildGoogleGenAIClient()
  }
  return cachedGoogleGenAIClient
}

function resolveGoogleApiKey(): string | undefined {
  return (
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    undefined
  )
}

/**
 * Parses the first embedding vector from an `embedContent` response.
 *
 * @param result - Raw `@google/genai` SDK response.
 * @returns Numeric values or an empty array when missing.
 */
export function extractGenAIEmbeddingValues(result: unknown): number[] {

  const asRecord = result as Record<string, unknown>
  const direct = asRecord?.embedding as { values?: number[] } | undefined
  if (Array.isArray(direct?.values)) {
    return direct.values
  }

  const list = asRecord?.embeddings as Array<{ values?: number[] }> | undefined
  if (Array.isArray(list) && Array.isArray(list[0]?.values)) {
    return list[0].values!
  }

  return []
}

/**
 * Embeds text via `ai.models.embedContent` (`@google/genai` only).
 *
 * @param contents - Prompt or raw text passed to the API.
 * @param model - Embedding model id (e.g. `gemini-embedding-2`).
 * @param config - Optional `outputDimensionality` for Embedding 2.
 * @returns Embedding vector values.
 *
 * Invariants:
 *
 * - Uses the shared `createGoogleGenAIClient()` singleton (Vertex or API key).
 * - Throws when the API returns an empty vector.
 */
export async function embedTextWithGoogleGenAI(
  contents: string,
  model: string,
  config?: GoogleGenAIEmbedConfig,
): Promise<number[]> {
  const perf = createQueryPerfTrace({ label: `google-genai-perf` })

  const ai = createGoogleGenAIClient()
  perf.mark(`client`)

  const embedConfig =
    config?.outputDimensionality !== undefined
      ? { outputDimensionality: config.outputDimensionality }
      : undefined

  const result = await ai.models.embedContent({
    model,
    contents,
    ...(embedConfig ? { config: embedConfig } : {}),
  } as never)
  perf.mark(`embed_api`)

  const embedding = extractGenAIEmbeddingValues(result)
  perf.mark(`parse`)

  if (embedding.length === 0) {
    throw new Error(`Invalid empty embedding from Google GenAI (${model})`)
  }

  perf.flush({
    path: `embedTextWithGoogleGenAI`,
    model,
    contentChars: contents.length,
    outputDimensionality: config?.outputDimensionality ?? null,
    embeddingDim: embedding.length,
    vertex: isVertexAIModeEnabled(),
  })

  return embedding
}

