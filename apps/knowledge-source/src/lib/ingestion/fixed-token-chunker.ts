/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/ingestion/fixed-token-chunker
 *
 * Phase 1 fixed-token chunking (character-window approximation).
 */

export type FixedTokenChunkConfig = {
  chunkTokens: number
  overlapTokens: number
  charsPerToken: number
}

export type FixedTokenChunk = {
  chunkIndex: number
  content: string
  tokenEstimate: number
  startOffset: number
  endOffset: number
}

const DEFAULT_CHUNK_TOKENS = 512
const DEFAULT_OVERLAP_TOKENS = 64
const DEFAULT_CHARS_PER_TOKEN = 4

export {
  DEFAULT_CHARS_PER_TOKEN,
  DEFAULT_CHUNK_TOKENS,
  DEFAULT_OVERLAP_TOKENS,
}

/**
 * Returns Phase 1 default chunking settings (env-overridable).
 */
export function getDefaultFixedTokenChunkConfig(): FixedTokenChunkConfig {
  const chunkTokens = readPositiveInt(
    process.env.KNOWLEDGE_INGEST_CHUNK_TOKENS,
    DEFAULT_CHUNK_TOKENS,
  )
  const overlapTokens = readPositiveInt(
    process.env.KNOWLEDGE_INGEST_CHUNK_OVERLAP_TOKENS,
    DEFAULT_OVERLAP_TOKENS,
  )
  const charsPerToken = readPositiveInt(
    process.env.KNOWLEDGE_INGEST_CHARS_PER_TOKEN,
    DEFAULT_CHARS_PER_TOKEN,
  )

  return {
    chunkTokens,
    overlapTokens: Math.min(overlapTokens, chunkTokens - 1),
    charsPerToken,
  }
}

/**
 * Splits markdown/text into fixed-size windows with overlap.
 *
 * @param text - Transformed markdown from I6.
 * @param config - Token window settings.
 * @returns Ordered chunks with parent text offsets.
 *
 * Invariants:
 *
 * - Empty input returns no chunks.
 * - `overlapTokens` is clamped below `chunkTokens`.
 */
export function fixedTokenChunk(
  text: string,
  config: FixedTokenChunkConfig = getDefaultFixedTokenChunkConfig(),
): FixedTokenChunk[] {

  const normalized = text.trim()
  if (!normalized) {
    return []
  }

  const chunkChars = config.chunkTokens * config.charsPerToken
  const overlapChars = config.overlapTokens * config.charsPerToken
  const step = Math.max(1, chunkChars - overlapChars)

  const chunks: FixedTokenChunk[] = []
  let start = 0
  let chunkIndex = 0

  while (start < normalized.length) {
    const end = Math.min(normalized.length, start + chunkChars)
    const content = normalized.slice(start, end).trim()
    if (content.length > 0) {
      chunks.push({
        chunkIndex,
        content,
        tokenEstimate: Math.ceil(content.length / config.charsPerToken),
        startOffset: start,
        endOffset: end,
      })
      chunkIndex += 1
    }
    if (end >= normalized.length) {
      break
    }
    start += step
  }

  return chunks
}

function readPositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback
  }
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }
  return parsed
}
