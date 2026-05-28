/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module knowledge-source/services/embeddings
 *
 * Configurable text embeddings (OpenAI or Google). Default Google model
 * is `gemini-embedding-2` via `gemini-embedding-2.ts`.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  embedGeminiEmbedding2Text,
  embedGeminiEmbedding2TextBatch,
  formatGeminiEmbedding2Content,
  GEMINI_EMBEDDING_2_MODEL_ID,
  isGeminiEmbedding2Model,
  type GeminiEmbedding2InputRole,
  type GeminiEmbedding2QueryTask,
} from '@/lib/services/gemini-embedding-2'
import { embedTextWithGoogleGenAI } from '@/lib/services/google-genai-client'

export {
  GEMINI_EMBEDDING_2_MODEL_ID,
  GEMINI_EMBEDDING_001_MODEL_ID,
  isGeminiEmbedding2Model,
  formatGeminiEmbedding2Content,
} from '@/lib/services/gemini-embedding-2'

export interface EmbeddingResult {
  embedding: number[]
  tokenCount: number
  provider: 'openai' | 'google'
}

export type EmbeddingProvider = 'openai' | 'google'

export type EmbeddingRequestOptions = {
  role?: GeminiEmbedding2InputRole
  title?: string | null
  queryTask?: GeminiEmbedding2QueryTask
  titles?: Array<string | null | undefined>
}

const OPENAI_EMBEDDING_MODEL = `text-embedding-3-small`

/**
 * Resolves the Google embedding model id from environment.
 *
 * @returns Model id (default `gemini-embedding-2`).
 */
export function resolveGoogleEmbeddingModel(): string {

  return (
    process.env.GOOGLE_EMBEDDING_MODEL?.trim() ||
    GEMINI_EMBEDDING_2_MODEL_ID
  )
}

function getEmbeddingProvider(): EmbeddingProvider {
  const provider = process.env.EMBEDDING_PROVIDER?.toLowerCase() as EmbeddingProvider
  if (provider && ['openai', 'google'].includes(provider)) {
    return provider
  }

  if (process.env.OPENAI_API_KEY && !process.env.GOOGLE_AI_API_KEY) {
    return 'openai'
  }
  if (process.env.GOOGLE_AI_API_KEY && !process.env.OPENAI_API_KEY) {
    return 'google'
  }
  if (process.env.OPENAI_API_KEY && process.env.GOOGLE_AI_API_KEY) {
    return 'openai'
  }

  throw new Error(
    'No embedding provider configured. Please set OPENAI_API_KEY or GOOGLE_AI_API_KEY',
  )
}

/**
 * Creates embeddings for text using OpenAI.
 *
 * @param text - Raw text to embed.
 * @returns Vector and token metadata.
 */
async function createOpenAIEmbedding(text: string): Promise<EmbeddingResult> {

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: text,
        model: OPENAI_EMBEDDING_MODEL,
      }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()

    if (!data.data || !data.data[0] || !data.data[0].embedding) {
      throw new Error('Invalid response from OpenAI API')
    }

    return {
      embedding: data.data[0].embedding,
      tokenCount: data.usage?.total_tokens || 0,
      provider: 'openai',
    }
  } catch (error) {
    console.error('Error creating OpenAI embedding:', error)
    throw new Error(
      `Failed to create OpenAI embedding: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    )
  }
}

/**
 * Legacy Google embed path (raw text, e.g. `gemini-embedding-001`).
 *
 * @param text - Unformatted content.
 * @param modelId - Google model id.
 * @returns Embedding result.
 */
async function createLegacyGoogleEmbedding(
  text: string,
  modelId: string,
): Promise<EmbeddingResult> {

  try {
    const embedding = await embedTextWithGoogleGenAI(text, modelId)
    return {
      embedding,
      tokenCount: 0,
      provider: 'google',
    }
  } catch (error) {
    console.error('Error creating Google AI embedding:', error)
    throw new Error(
      `Failed to create Google AI embedding: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    )
  }
}

/**
 * Creates one Google embedding (Embedding 2 or legacy model).
 *
 * @param text - Raw text.
 * @param options - Role/title for Embedding 2 prompt formatting.
 * @returns Embedding result.
 */
async function createGoogleEmbedding(
  text: string,
  options?: EmbeddingRequestOptions,
): Promise<EmbeddingResult> {

  const modelId = resolveGoogleEmbeddingModel()
  if (isGeminiEmbedding2Model(modelId)) {
    const role = options?.role ?? `query`
    const formatted = formatGeminiEmbedding2Content({
      role,
      content: text,
      title: options?.title,
      queryTask: options?.queryTask,
    })
    const embedding = await embedGeminiEmbedding2Text(formatted, modelId)
    return {
      embedding,
      tokenCount: 0,
      provider: 'google',
    }
  }

  return createLegacyGoogleEmbedding(text, modelId)
}

/**
 * Creates embeddings for text using the configured provider.
 *
 * @param text - Text to embed.
 * @param options - Embedding 2 role/title when Google + v2 model.
 * @returns Vector and provider metadata.
 */
export async function createEmbedding(
  text: string,
  options?: EmbeddingRequestOptions,
): Promise<EmbeddingResult> {

  const provider = getEmbeddingProvider()

  switch (provider) {
    case 'openai':
      return createOpenAIEmbedding(text)
    case 'google':
      return createGoogleEmbedding(text, options)
    default:
      throw new Error(`Unsupported embedding provider: ${provider}`)
  }
}

/**
 * Batch-embeds texts with OpenAI.
 *
 * @param texts - Chunk bodies.
 * @returns One result per input.
 */
async function createOpenAIEmbeddingsBatch(
  texts: string[],
): Promise<EmbeddingResult[]> {

  try {
    const batchSize = 100
    const results: EmbeddingResult[] = []

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize)

      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: batch,
          model: OPENAI_EMBEDDING_MODEL,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (!data.data || !Array.isArray(data.data)) {
        throw new Error('Invalid response from OpenAI API')
      }

      const batchResults = data.data.map((item: any) => ({
        embedding: item.embedding,
        tokenCount: 0,
        provider: 'openai' as const,
      }))

      results.push(...batchResults)
    }

    return results
  } catch (error) {
    console.error('Error creating OpenAI embeddings batch:', error)
    throw new Error(
      `Failed to create OpenAI embeddings batch: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    )
  }
}

/**
 * Batch-embeds with legacy Google models (raw text).
 *
 * @param texts - Chunk bodies.
 * @param modelId - Google model id.
 * @returns One result per input.
 */
async function createLegacyGoogleEmbeddingsBatch(
  texts: string[],
  modelId: string,
): Promise<EmbeddingResult[]> {

  try {
    const results: EmbeddingResult[] = []

    for (const text of texts) {
      const embedding = await embedTextWithGoogleGenAI(text, modelId)
      results.push({
        embedding: embedding,
        tokenCount: 0,
        provider: 'google',
      })

      await new Promise((resolve) => setTimeout(resolve, 100))
    }

    return results
  } catch (error) {
    console.error('Error creating Google AI embeddings batch:', error)
    throw new Error(
      `Failed to create Google AI embeddings batch: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    )
  }
}

/**
 * Batch-embeds with Google (Embedding 2 formatted or legacy).
 *
 * @param texts - Chunk bodies.
 * @param options - Document role + optional titles for Embedding 2.
 * @returns One result per input.
 */
async function createGoogleEmbeddingsBatch(
  texts: string[],
  options?: EmbeddingRequestOptions,
): Promise<EmbeddingResult[]> {

  const modelId = resolveGoogleEmbeddingModel()
  if (isGeminiEmbedding2Model(modelId)) {
    const role = options?.role ?? `document`
    const formatted = texts.map((text, index) =>
      formatGeminiEmbedding2Content({
        role,
        content: text,
        title: options?.titles?.[index] ?? options?.title,
        queryTask: options?.queryTask,
      }),
    )
    const vectors = await embedGeminiEmbedding2TextBatch(formatted, modelId)
    return vectors.map((embedding) => ({
      embedding,
      tokenCount: 0,
      provider: 'google' as const,
    }))
  }

  return createLegacyGoogleEmbeddingsBatch(texts, modelId)
}

/**
 * Batch-embeds texts with the configured provider.
 *
 * @param texts - Texts to embed.
 * @param options - Embedding 2 formatting options for Google v2.
 * @returns Vectors in input order.
 */
export async function createEmbeddingsBatch(
  texts: string[],
  options?: EmbeddingRequestOptions,
): Promise<EmbeddingResult[]> {

  const provider = getEmbeddingProvider()

  switch (provider) {
    case 'openai':
      return createOpenAIEmbeddingsBatch(texts)
    case 'google':
      return createGoogleEmbeddingsBatch(texts, options)
    default:
      throw new Error(`Unsupported embedding provider: ${provider}`)
  }
}

/**
 * Returns the active embedding provider id.
 */
export function getCurrentEmbeddingProvider(): EmbeddingProvider {

  return getEmbeddingProvider()
}

/**
 * Returns the active Google embedding model id when provider is Google.
 */
export function getCurrentGoogleEmbeddingModel(): string | null {

  if (getEmbeddingProvider() !== 'google') {
    return null
  }
  return resolveGoogleEmbeddingModel()
}

/**
 * Validates text length for the active provider.
 *
 * @param text - Candidate string.
 * @returns Whether embedding is allowed.
 */
export function isValidForEmbedding(text: string): boolean {

  if (!text || text.trim().length === 0) {
    return false
  }

  const provider = getEmbeddingProvider()
  const maxChars = 30000

  switch (provider) {
    case 'openai':
      if (text.length > maxChars) {
        return false
      }
      break
    case 'google':
      if (text.length > maxChars) {
        return false
      }
      break
  }

  return true
}
