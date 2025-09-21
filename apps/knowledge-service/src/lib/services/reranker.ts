/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
/**
 * Reranker Service
 * Provides optional reranking capabilities for search results using various algorithms
 */

import { SearchResult } from './search'

export interface RerankerConfig {
  enabled: boolean
  method: 'cross-encoder' | 'bm25-boost' | 'hybrid-score' | 'custom'
  model?: string
  topK?: number
  boostFactors?: {
    recency: number
    popularity: number
    contentLength: number
    metadataRichness: number
  }
  customWeights?: {
    similarity: number
    keywordMatch: number
    titleMatch: number
    contentMatch: number
  }
}

export interface RerankerResult extends SearchResult {
  rerankScore: number
  rerankMethod: string
  originalScore: number
}

/**
 * Default reranker configuration
 */
export const DEFAULT_RERANKER_CONFIG: RerankerConfig = {
  enabled: false,
  method: 'hybrid-score',
  topK: 50,
  boostFactors: {
    recency: 0.1,
    popularity: 0.05,
    contentLength: 0.02,
    metadataRichness: 0.03
  },
  customWeights: {
    similarity: 0.6,
    keywordMatch: 0.2,
    titleMatch: 0.15,
    contentMatch: 0.05
  }
}

/**
 * Rerank search results using the specified method
 */
export async function rerankResults(
  results: SearchResult[],
  query: string,
  config: RerankerConfig
): Promise<RerankerResult[]> {
  if (!config.enabled || results.length === 0) {
    return results.map(result => ({
      ...result,
      rerankScore: result.score,
      rerankMethod: 'none',
      originalScore: result.score
    }))
  }

  // Limit to topK results for reranking
  const topResults = config.topK ? results.slice(0, config.topK) : results

  let rerankedResults: RerankerResult[]

  switch (config.method) {
    case 'cross-encoder':
      rerankedResults = await rerankWithCrossEncoder(topResults, query, config)
      break
    case 'bm25-boost':
      rerankedResults = await rerankWithBM25Boost(topResults, query, config)
      break
    case 'hybrid-score':
      rerankedResults = await rerankWithHybridScore(topResults, query, config)
      break
    case 'custom':
      rerankedResults = await rerankWithCustomWeights(topResults, query, config)
      break
    default:
      rerankedResults = topResults.map(result => ({
        ...result,
        rerankScore: result.score,
        rerankMethod: 'none',
        originalScore: result.score
      }))
  }

  // Sort by rerank score
  rerankedResults.sort((a, b) => b.rerankScore - a.rerankScore)

  return rerankedResults
}

/**
 * Rerank using cross-encoder model (placeholder for future implementation)
 */
async function rerankWithCrossEncoder(
  results: SearchResult[],
  query: string,
  config: RerankerConfig
): Promise<RerankerResult[]> {
  // This would integrate with a cross-encoder model like sentence-transformers
  // For now, we'll use a simplified approach
  
  const queryLower = query.toLowerCase()
  const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2)
  
  return results.map(result => {
    const content = result.content.toLowerCase()
    const title = result.metadata?.title?.toLowerCase() || ''
    
    // Calculate cross-encoder-like score
    let crossEncoderScore = 0
    
    // Title matching (higher weight)
    for (const word of queryWords) {
      if (title.includes(word)) {
        crossEncoderScore += 0.3
      }
    }
    
    // Content matching
    for (const word of queryWords) {
      const matches = (content.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length
      crossEncoderScore += matches * 0.1
    }
    
    // Combine with original score
    const rerankScore = (result.score * 0.7) + (crossEncoderScore * 0.3)
    
    return {
      ...result,
      rerankScore: Math.min(rerankScore, 1.0),
      rerankMethod: 'cross-encoder',
      originalScore: result.score
    }
  })
}

/**
 * Rerank using BM25 boost
 */
async function rerankWithBM25Boost(
  results: SearchResult[],
  query: string,
  config: RerankerConfig
): Promise<RerankerResult[]> {
  const queryLower = query.toLowerCase()
  const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2)
  
  return results.map(result => {
    const content = result.content.toLowerCase()
    const title = result.metadata?.title?.toLowerCase() || ''
    
    // Calculate BM25-like score
    let bm25Score = 0
    
    // Title BM25 (higher weight)
    bm25Score += calculateBM25Score(queryWords, title, 2.0)
    
    // Content BM25
    bm25Score += calculateBM25Score(queryWords, content, 1.0)
    
    // Combine with original score
    const rerankScore = (result.score * 0.6) + (bm25Score * 0.4)
    
    return {
      ...result,
      rerankScore: Math.min(rerankScore, 1.0),
      rerankMethod: 'bm25-boost',
      originalScore: result.score
    }
  })
}

/**
 * Rerank using hybrid scoring
 */
async function rerankWithHybridScore(
  results: SearchResult[],
  query: string,
  config: RerankerConfig
): Promise<RerankerResult[]> {
  const queryLower = query.toLowerCase()
  const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2)
  
  return results.map(result => {
    let hybridScore = result.score
    
    // Apply boost factors
    if (config.boostFactors) {
      // Recency boost
      if (config.boostFactors.recency > 0) {
        const daysSinceCreated = (Date.now() - new Date(result.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        const recencyBoost = Math.max(0, 1 - (daysSinceCreated / 30)) // Decay over 30 days
        hybridScore += recencyBoost * config.boostFactors.recency
      }
      
      // Content length boost
      if (config.boostFactors.contentLength > 0) {
        const lengthBoost = Math.min(result.content.length / 1000, 2) // Cap at 2x boost
        hybridScore += lengthBoost * config.boostFactors.contentLength
      }
      
      // Metadata richness boost
      if (config.boostFactors.metadataRichness > 0) {
        const metadataKeys = result.metadata ? Object.keys(result.metadata).length : 0
        hybridScore += metadataKeys * config.boostFactors.metadataRichness
      }
    }
    
    return {
      ...result,
      rerankScore: Math.min(hybridScore, 1.0),
      rerankMethod: 'hybrid-score',
      originalScore: result.score
    }
  })
}

/**
 * Rerank using custom weights
 */
async function rerankWithCustomWeights(
  results: SearchResult[],
  query: string,
  config: RerankerConfig
): Promise<RerankerResult[]> {
  const queryLower = query.toLowerCase()
  const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2)
  
  return results.map(result => {
    const content = result.content.toLowerCase()
    const title = result.metadata?.title?.toLowerCase() || ''
    
    let customScore = 0
    
    if (config.customWeights) {
      // Similarity score
      customScore += result.score * config.customWeights.similarity
      
      // Keyword match score
      let keywordScore = 0
      for (const word of queryWords) {
        const contentMatches = (content.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length
        const titleMatches = (title.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length
        keywordScore += (contentMatches + titleMatches * 2) / queryWords.length
      }
      customScore += keywordScore * config.customWeights.keywordMatch
      
      // Title match score
      let titleScore = 0
      for (const word of queryWords) {
        if (title.includes(word)) {
          titleScore += 1
        }
      }
      titleScore = titleScore / queryWords.length
      customScore += titleScore * config.customWeights.titleMatch
      
      // Content match score
      let contentScore = 0
      for (const word of queryWords) {
        if (content.includes(word)) {
          contentScore += 1
        }
      }
      contentScore = contentScore / queryWords.length
      customScore += contentScore * config.customWeights.contentMatch
    }
    
    return {
      ...result,
      rerankScore: Math.min(customScore, 1.0),
      rerankMethod: 'custom',
      originalScore: result.score
    }
  })
}

/**
 * Calculate BM25 score for a query and document
 */
function calculateBM25Score(queryWords: string[], document: string, weight: number = 1.0): number {
  const k1 = 1.2
  const b = 0.75
  const avgDocLength = 1000 // Average document length
  
  const docWords = document.split(/\s+/)
  const docLength = docWords.length
  
  let score = 0
  
  for (const word of queryWords) {
    const termFreq = (document.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length
    
    if (termFreq > 0) {
      const idf = Math.log((1000 + 1) / (1 + 1)) // Simplified IDF
      const tf = (termFreq * (k1 + 1)) / (termFreq + k1 * (1 - b + b * (docLength / avgDocLength)))
      score += idf * tf * weight
    }
  }
  
  return Math.min(score / 10, 1.0) // Normalize to 0-1 range
}

/**
 * Get reranker configuration from environment or database
 */
export async function getRerankerConfig(tenantId: string): Promise<RerankerConfig> {
  // For now, return default config
  // In a real implementation, this would fetch from database
  return {
    ...DEFAULT_RERANKER_CONFIG,
    // Override with environment variables if set
    enabled: process.env.RERANKER_ENABLED === 'true',
    method: (process.env.RERANKER_METHOD as any) || 'hybrid-score',
    topK: parseInt(process.env.RERANKER_TOP_K || '50')
  }
}

/**
 * Update reranker configuration
 */
export async function updateRerankerConfig(tenantId: string, config: Partial<RerankerConfig>): Promise<RerankerConfig> {
  // In a real implementation, this would save to database
  const currentConfig = await getRerankerConfig(tenantId)
  const updatedConfig = { ...currentConfig, ...config }
  
  // Validate configuration
  validateRerankerConfig(updatedConfig)
  
  return updatedConfig
}

/**
 * Validate reranker configuration
 */
export function validateRerankerConfig(config: RerankerConfig): void {
  if (config.topK && (config.topK < 1 || config.topK > 1000)) {
    throw new Error('TopK must be between 1 and 1000')
  }
  
  if (config.boostFactors) {
    const factors = config.boostFactors
    if (factors.recency < 0 || factors.recency > 1) {
      throw new Error('Recency boost factor must be between 0 and 1')
    }
    if (factors.popularity < 0 || factors.popularity > 1) {
      throw new Error('Popularity boost factor must be between 0 and 1')
    }
    if (factors.contentLength < 0 || factors.contentLength > 1) {
      throw new Error('Content length boost factor must be between 0 and 1')
    }
    if (factors.metadataRichness < 0 || factors.metadataRichness > 1) {
      throw new Error('Metadata richness boost factor must be between 0 and 1')
    }
  }
  
  if (config.customWeights) {
    const weights = config.customWeights
    const totalWeight = weights.similarity + weights.keywordMatch + weights.titleMatch + weights.contentMatch
    if (Math.abs(totalWeight - 1.0) > 0.01) {
      throw new Error('Custom weights must sum to 1.0')
    }
  }
}
