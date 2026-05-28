/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/services/gemini-embedding-2
 *
 * Gemini Embedding 2 (`gemini-embedding-2`) helpers: asymmetric task
 * prompts and embed calls via `@google/genai` (`google-genai-client`).
 */

import {
  embedTextWithGoogleGenAI,
  extractGenAIEmbeddingValues,
} from '@/lib/services/google-genai-client'

export const GEMINI_EMBEDDING_2_MODEL_ID = `gemini-embedding-2`

export const GEMINI_EMBEDDING_001_MODEL_ID = `gemini-embedding-001`

const DEFAULT_QUERY_TASK = `search result`

const MIN_OUTPUT_DIMENSIONALITY = 128

const MAX_OUTPUT_DIMENSIONALITY = 3072

export type GeminiEmbedding2QueryTask =
  | `search result`
  | `question answering`
  | `fact checking`
  | `code retrieval`

export type GeminiEmbedding2InputRole = `query` | `document`

export type FormatGeminiEmbedding2Input = {
  role: GeminiEmbedding2InputRole
  content: string
  title?: string | null
  queryTask?: GeminiEmbedding2QueryTask
}

/** @deprecated Use `extractGenAIEmbeddingValues` from `google-genai-client`. */
export const extractGeminiEmbeddingValues = extractGenAIEmbeddingValues

/**
 * Returns true when the configured model id is Embedding 2 family.
 *
 * @param modelId - `GOOGLE_EMBEDDING_MODEL` or caller override.
 *
 * Invariants:
 *
 * - Exact match on `gemini-embedding-2` or prefix `gemini-embedding-2`
 *   (version suffixes).
 */
export function isGeminiEmbedding2Model(modelId: string): boolean {

  const normalized = modelId.trim().toLowerCase()
  return (
    normalized === GEMINI_EMBEDDING_2_MODEL_ID ||
    normalized.startsWith(`${GEMINI_EMBEDDING_2_MODEL_ID}`)
  )
}

/**
 * Builds Embedding 2 prompt text (no `taskType` config field).
 *
 * @param input - Query or document role plus raw content.
 * @returns Formatted string for `embedContent.contents`.
 *
 * Invariants:
 *
 * - Query role uses `task: … | query: …` asymmetric format.
 * - Document role uses `title: … | text: …` (`none` when title absent).
 */
export function formatGeminiEmbedding2Content(
  input: FormatGeminiEmbedding2Input,
): string {

  const content = input.content.trim()
  if (input.role === `query`) {
    const task = input.queryTask ?? DEFAULT_QUERY_TASK
    return `task: ${task} | query: ${content}`
  }

  const title =
    input.title && input.title.trim().length > 0
      ? input.title.trim()
      : `none`
  return `title: ${title} | text: ${content}`
}

/**
 * Resolves optional `outputDimensionality` from environment.
 *
 * @returns Parsed dimension count or undefined for model default.
 *
 * Invariants:
 *
 * - Reads `GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY` when set.
 * - Values outside 128–3072 are ignored (model default used).
 */
export function resolveGeminiEmbeddingOutputDimensionality():
  | number
  | undefined {

  const raw = process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY?.trim()
  if (!raw) {
    return undefined
  }

  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) {
    return undefined
  }
  if (
    parsed < MIN_OUTPUT_DIMENSIONALITY ||
    parsed > MAX_OUTPUT_DIMENSIONALITY
  ) {
    return undefined
  }

  return parsed
}

/**
 * Embeds one formatted string with `gemini-embedding-2`.
 *
 * @param formattedContent - Output of `formatGeminiEmbedding2Content`.
 * @param modelId - Model id override (default Embedding 2).
 * @returns Embedding vector values.
 *
 * Invariants:
 *
 * - Always uses `@google/genai` via `embedTextWithGoogleGenAI`.
 * - Throws when the API returns an empty vector.
 */
export async function embedGeminiEmbedding2Text(
  formattedContent: string,
  modelId: string = GEMINI_EMBEDDING_2_MODEL_ID,
): Promise<number[]> {

  const outputDimensionality = resolveGeminiEmbeddingOutputDimensionality()
  return embedTextWithGoogleGenAI(
    formattedContent,
    modelId,
    outputDimensionality !== undefined
      ? { outputDimensionality }
      : undefined,
  )
}

/**
 * Embeds multiple formatted strings sequentially (rate-limit safe).
 *
 * @param formattedContents - One prompt per index.
 * @param modelId - Model id override.
 * @returns Vectors in the same order as inputs.
 *
 * Invariants:
 *
 * - One API call per item (matches prior Google batch behaviour).
 */
export async function embedGeminiEmbedding2TextBatch(
  formattedContents: string[],
  modelId: string = GEMINI_EMBEDDING_2_MODEL_ID,
): Promise<number[][]> {

  const vectors: number[][] = []
  for (const formatted of formattedContents) {
    vectors.push(await embedGeminiEmbedding2Text(formatted, modelId))
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return vectors
}
