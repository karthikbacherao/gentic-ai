/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Embeddings service for creating vector embeddings from text content
 * Supports both OpenAI and Google Generative AI
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { createGoogleGenAIClient } from '@/lib/services/google-genai-client'

export interface EmbeddingResult {
  embedding: number[]
  tokenCount: number
  provider: 'openai' | 'google'
}

export type EmbeddingProvider = 'openai' | 'google'
const GOOGLE_EMBEDDING_MODEL =
  process.env.GOOGLE_EMBEDDING_MODEL || 'gemini-embedding-001'

// Get the configured embedding provider
function getEmbeddingProvider(): EmbeddingProvider {
  const provider = process.env.EMBEDDING_PROVIDER?.toLowerCase() as EmbeddingProvider
  if (provider && ['openai', 'google'].includes(provider)) {
    return provider
  }
  
  // Default to OpenAI if both keys are available, otherwise use the available one
  if (process.env.OPENAI_API_KEY && !process.env.GOOGLE_AI_API_KEY) {
    return 'openai'
  } else if (process.env.GOOGLE_AI_API_KEY && !process.env.OPENAI_API_KEY) {
    return 'google'
  } else if (process.env.OPENAI_API_KEY && process.env.GOOGLE_AI_API_KEY) {
    return 'openai' // Default to OpenAI when both are available
  } else {
    throw new Error('No embedding provider configured. Please set OPENAI_API_KEY or GOOGLE_AI_API_KEY')
  }
}

/**
 * Creates embeddings for text content using OpenAI API
 * @param text - The text to create embeddings for
 * @returns Promise containing the embedding vector and token count
 */
async function createOpenAIEmbedding(text: string): Promise<EmbeddingResult> {
  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: text,
        model: 'text-embedding-3-small' // Using the latest embedding model
      })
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
      provider: 'openai'
    }
  } catch (error) {
    console.error('Error creating OpenAI embedding:', error)
    throw new Error(`Failed to create OpenAI embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Creates embeddings for text content using Google Generative AI
 * @param text - The text to create embeddings for
 * @returns Promise containing the embedding vector and token count
 */
async function createGoogleEmbedding(text: string): Promise<EmbeddingResult> {
  try {
    if (process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === 'true') {
      const ai = createGoogleGenAIClient()
      const result = await ai.models.embedContent({
        model: GOOGLE_EMBEDDING_MODEL,
        contents: text,
      } as never)
      const embedding = extractEmbeddingValues(result)

      if (!embedding || embedding.length === 0) {
        throw new Error('Invalid response from Google AI API')
      }

      return {
        embedding,
        tokenCount: 0,
        provider: 'google',
      }
    }

    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
    const model = genAI.getGenerativeModel({ model: GOOGLE_EMBEDDING_MODEL })

    const result = await model.embedContent(text)
    const embedding = result.embedding.values

    if (!embedding || embedding.length === 0) {
      throw new Error('Invalid response from Google AI API')
    }

    return {
      embedding: embedding,
      tokenCount: 0, // Google AI doesn't provide token count in the same way
      provider: 'google'
    }
  } catch (error) {
    console.error('Error creating Google AI embedding:', error)
    throw new Error(`Failed to create Google AI embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Creates embeddings for text content using the configured provider
 * @param text - The text to create embeddings for
 * @returns Promise containing the embedding vector and token count
 */
export async function createEmbedding(text: string): Promise<EmbeddingResult> {
  const provider = getEmbeddingProvider()
  
  switch (provider) {
    case 'openai':
      return createOpenAIEmbedding(text)
    case 'google':
      return createGoogleEmbedding(text)
    default:
      throw new Error(`Unsupported embedding provider: ${provider}`)
  }
}

/**
 * Creates embeddings for multiple text chunks in batch using OpenAI
 * @param texts - Array of text chunks to create embeddings for
 * @returns Promise containing array of embedding results
 */
async function createOpenAIEmbeddingsBatch(texts: string[]): Promise<EmbeddingResult[]> {
  try {
    // OpenAI allows up to 2048 inputs per request
    const batchSize = 100 // Process in smaller batches to avoid rate limits
    const results: EmbeddingResult[] = []

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize)
      
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: batch,
          model: 'text-embedding-3-small'
        })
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
        tokenCount: 0, // Token count is not provided per item in batch requests
        provider: 'openai' as const
      }))

      results.push(...batchResults)
    }

    return results
  } catch (error) {
    console.error('Error creating OpenAI embeddings batch:', error)
    throw new Error(`Failed to create OpenAI embeddings batch: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Creates embeddings for multiple text chunks in batch using Google AI
 * @param texts - Array of text chunks to create embeddings for
 * @returns Promise containing array of embedding results
 */
async function createGoogleEmbeddingsBatch(texts: string[]): Promise<EmbeddingResult[]> {
  try {
    const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === 'true'
    const ai = useVertex ? createGoogleGenAIClient() : null
    const model = useVertex
      ? null
      : new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!).getGenerativeModel({
          model: GOOGLE_EMBEDDING_MODEL,
        })

    // Google AI processes one text at a time, so we'll process them sequentially
    // to avoid rate limits
    const results: EmbeddingResult[] = []

    for (const text of texts) {
      const embedding = useVertex
        ? extractEmbeddingValues(
            await ai!.models.embedContent({
              model: GOOGLE_EMBEDDING_MODEL,
              contents: text,
            } as never)
          )
        : (await model!.embedContent(text)).embedding.values

      if (!embedding || embedding.length === 0) {
        throw new Error('Invalid response from Google AI API')
      }

      results.push({
        embedding: embedding,
        tokenCount: 0, // Google AI doesn't provide token count in the same way
        provider: 'google'
      })

      // Add a small delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    return results
  } catch (error) {
    console.error('Error creating Google AI embeddings batch:', error)
    throw new Error(`Failed to create Google AI embeddings batch: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

function extractEmbeddingValues(result: unknown): number[] {
  const asAny = result as Record<string, unknown>

  const direct = asAny?.embedding as { values?: number[] } | undefined
  if (Array.isArray(direct?.values)) {
    return direct.values
  }

  const list = asAny?.embeddings as Array<{ values?: number[] }> | undefined
  if (Array.isArray(list) && Array.isArray(list[0]?.values)) {
    return list[0].values!
  }

  return []
}

/**
 * Creates embeddings for multiple text chunks in batch using the configured provider
 * @param texts - Array of text chunks to create embeddings for
 * @returns Promise containing array of embedding results
 */
export async function createEmbeddingsBatch(texts: string[]): Promise<EmbeddingResult[]> {
  const provider = getEmbeddingProvider()
  
  switch (provider) {
    case 'openai':
      return createOpenAIEmbeddingsBatch(texts)
    case 'google':
      return createGoogleEmbeddingsBatch(texts)
    default:
      throw new Error(`Unsupported embedding provider: ${provider}`)
  }
}

/**
 * Gets the current embedding provider
 * @returns The current embedding provider
 */
export function getCurrentEmbeddingProvider(): EmbeddingProvider {
  return getEmbeddingProvider()
}

/**
 * Validates if text is suitable for embedding (not too long, not empty)
 * @param text - The text to validate
 * @returns boolean indicating if the text is valid for embedding
 */
export function isValidForEmbedding(text: string): boolean {
  if (!text || text.trim().length === 0) {
    return false
  }
  
  // Different providers have different limits
  const provider = getEmbeddingProvider()
  
  switch (provider) {
    case 'openai':
      // OpenAI has a limit of 8192 tokens for text-embedding-3-small
      // Roughly 1 token = 4 characters, so we'll use 30000 characters as a safe limit
      if (text.length > 30000) {
        return false
      }
      break
    case 'google':
      // Google Gemini embeddings have a limit of around 8192 tokens
      // Roughly 1 token = 4 characters, so we'll use 30000 characters as a safe limit
      if (text.length > 30000) {
        return false
      }
      break
  }

  return true
}
