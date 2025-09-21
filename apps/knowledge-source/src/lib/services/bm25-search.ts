/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
/**
 * BM25 Full-Text Search Service
 * Provides BM25-based full-text search capabilities for hybrid search
 */

import { supabase } from '@/lib/supabase'

export interface BM25Config {
  enabled: boolean
  k1: number
  b: number
  weight: number
  minTermFreq: number
  maxTerms: number
  boostFields: {
    title: number
    content: number
    metadata: number
  }
}

export interface BM25SearchResult {
  id: string
  content: string
  metadata?: any
  bm25Score: number
  url: string
  websiteId: string
  urlId: string
  provider: string
  createdAt: string
  updatedAt: string
  matchedTerms: string[]
  fieldScores: {
    title: number
    content: number
    metadata: number
  }
}

export interface BM25SearchResponse {
  results: BM25SearchResult[]
  total: number
  query: string
  config: BM25Config
  executionTime: number
  matchedTerms: string[]
}

/**
 * Default BM25 configuration
 */
export const DEFAULT_BM25_CONFIG: BM25Config = {
  enabled: false,
  k1: 1.2,
  b: 0.75,
  weight: 0.3, // Weight relative to vector search
  minTermFreq: 1,
  maxTerms: 100,
  boostFields: {
    title: 2.0,
    content: 1.0,
    metadata: 1.5
  }
}

/**
 * Perform BM25 full-text search
 */
export async function searchWithBM25(
  query: string,
  tenantId: string,
  config: BM25Config,
  limit: number = 10,
  websiteIds?: string[]
): Promise<BM25SearchResponse> {
  const startTime = Date.now()
  
  if (!config.enabled) {
    return {
      results: [],
      total: 0,
      query,
      config,
      executionTime: Date.now() - startTime,
      matchedTerms: []
    }
  }
  
  try {
    // Process query terms
    const queryTerms = processQueryTerms(query, config)
    
    if (queryTerms.length === 0) {
      return {
        results: [],
        total: 0,
        query,
        config,
        executionTime: Date.now() - startTime,
        matchedTerms: []
      }
    }
    
    // Get documents for BM25 calculation
    if (!supabase) {
      throw new Error('Supabase not configured')
    }
    let dbQuery = supabase
      .from('AskbDocument')
      .select(`
        id,
        content,
        metadata,
        "tenantId",
        "urlId",
        "websiteId",
        provider,
        "createdAt",
        "updatedAt",
        "AskbDiscoveredUrl"!inner(url),
        "AskbWebsite"!inner(url)
      `)
      .eq('tenantId', tenantId)
    
    if (websiteIds && websiteIds.length > 0) {
      dbQuery = dbQuery.in('websiteId', websiteIds)
    }
    
    const { data: documents, error } = await dbQuery
    
    if (error) {
      throw new Error(`Database query failed: ${error.message}`)
    }
    
    if (!documents || documents.length === 0) {
      return {
        results: [],
        total: 0,
        query,
        config,
        executionTime: Date.now() - startTime,
        matchedTerms: queryTerms
      }
    }
    
    // Calculate BM25 scores
    const results = calculateBM25Scores(documents, queryTerms, config)
    
    // Sort by BM25 score
    results.sort((a, b) => b.bm25Score - a.bm25Score)
    
    // Apply limit
    const limitedResults = results.slice(0, limit)
    
    return {
      results: limitedResults,
      total: results.length,
      query,
      config,
      executionTime: Date.now() - startTime,
      matchedTerms: queryTerms
    }
    
  } catch (error) {
    console.error('BM25 search error:', error)
    throw new Error(`BM25 search failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Process query terms for BM25 search
 */
function processQueryTerms(query: string, config: BM25Config): string[] {
  // Convert to lowercase and split into terms
  const terms = query.toLowerCase()
    .split(/\s+/)
    .map(term => term.replace(/[^\w]/g, '')) // Remove non-word characters
    .filter(term => term.length > 2) // Filter short terms
    .slice(0, config.maxTerms) // Limit number of terms
  
  // Remove duplicates
  return Array.from(new Set(terms))
}

/**
 * Calculate BM25 scores for documents
 */
function calculateBM25Scores(
  documents: any[],
  queryTerms: string[],
  config: BM25Config
): BM25SearchResult[] {
  // Calculate average document length
  const totalLength = documents.reduce((sum, doc) => sum + doc.content.length, 0)
  const avgDocLength = totalLength / documents.length
  
  // Calculate document frequencies for each term
  const docFrequencies = new Map<string, number>()
  for (const term of queryTerms) {
    let df = 0
    for (const doc of documents) {
      if (containsTerm(doc, term)) {
        df++
      }
    }
    docFrequencies.set(term, df)
  }
  
  // Calculate BM25 scores
  return documents.map(doc => {
    const fieldScores = {
      title: calculateFieldBM25Score(doc.metadata?.title || '', queryTerms, config, avgDocLength, docFrequencies),
      content: calculateFieldBM25Score(doc.content, queryTerms, config, avgDocLength, docFrequencies),
      metadata: calculateFieldBM25Score(JSON.stringify(doc.metadata || {}), queryTerms, config, avgDocLength, docFrequencies)
    }
    
    // Calculate weighted BM25 score
    const bm25Score = (
      fieldScores.title * config.boostFields.title +
      fieldScores.content * config.boostFields.content +
      fieldScores.metadata * config.boostFields.metadata
    ) / (config.boostFields.title + config.boostFields.content + config.boostFields.metadata)
    
    // Find matched terms
    const matchedTerms = queryTerms.filter(term => containsTerm(doc, term))
    
    return {
      id: doc.id,
      content: doc.content,
      metadata: doc.metadata,
      bm25Score: Math.min(bm25Score, 1.0), // Normalize to 0-1
      url: doc.DiscoveredUrl?.url || '',
      websiteId: doc.websiteId,
      urlId: doc.urlId,
      provider: doc.provider,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      matchedTerms,
      fieldScores
    }
  }).filter(result => result.bm25Score > 0) // Filter out zero scores
}

/**
 * Calculate BM25 score for a specific field
 */
function calculateFieldBM25Score(
  fieldText: string,
  queryTerms: string[],
  config: BM25Config,
  avgDocLength: number,
  docFrequencies: Map<string, number>
): number {
  const fieldWords = fieldText.toLowerCase().split(/\s+/)
  const fieldLength = fieldWords.length
  
  let score = 0
  
  for (const term of queryTerms) {
    const termFreq = (fieldText.toLowerCase().match(new RegExp(`\\b${term}\\b`, 'g')) || []).length
    
    if (termFreq >= config.minTermFreq) {
      const df = docFrequencies.get(term) || 1
      const idf = Math.log((1000 + 1) / (df + 1)) // Simplified IDF calculation
      const tf = (termFreq * (config.k1 + 1)) / (termFreq + config.k1 * (1 - config.b + config.b * (fieldLength / avgDocLength)))
      score += idf * tf
    }
  }
  
  return score
}

/**
 * Check if document contains a term
 */
function containsTerm(doc: any, term: string): boolean {
  const searchText = [
    doc.content,
    doc.metadata?.title || '',
    JSON.stringify(doc.metadata || {})
  ].join(' ').toLowerCase()
  
  return searchText.includes(term)
}

/**
 * Get BM25 configuration from environment or database
 */
export async function getBM25Config(tenantId: string): Promise<BM25Config> {
  // For now, return default config
  // In a real implementation, this would fetch from database
  return {
    ...DEFAULT_BM25_CONFIG,
    // Override with environment variables if set
    enabled: process.env.BM25_ENABLED === 'true',
    k1: parseFloat(process.env.BM25_K1 || '1.2'),
    b: parseFloat(process.env.BM25_B || '0.75'),
    weight: parseFloat(process.env.BM25_WEIGHT || '0.3')
  }
}

/**
 * Update BM25 configuration
 */
export async function updateBM25Config(tenantId: string, config: Partial<BM25Config>): Promise<BM25Config> {
  // In a real implementation, this would save to database
  const currentConfig = await getBM25Config(tenantId)
  const updatedConfig = { ...currentConfig, ...config }
  
  // Validate configuration
  validateBM25Config(updatedConfig)
  
  return updatedConfig
}

/**
 * Validate BM25 configuration
 */
export function validateBM25Config(config: BM25Config): void {
  if (config.k1 < 0 || config.k1 > 3) {
    throw new Error('k1 parameter must be between 0 and 3')
  }
  
  if (config.b < 0 || config.b > 1) {
    throw new Error('b parameter must be between 0 and 1')
  }
  
  if (config.weight < 0 || config.weight > 1) {
    throw new Error('weight must be between 0 and 1')
  }
  
  if (config.minTermFreq < 1) {
    throw new Error('minTermFreq must be at least 1')
  }
  
  if (config.maxTerms < 1 || config.maxTerms > 1000) {
    throw new Error('maxTerms must be between 1 and 1000')
  }
  
  if (config.boostFields) {
    const fields = config.boostFields
    if (fields.title < 0 || fields.content < 0 || fields.metadata < 0) {
      throw new Error('boost field values must be non-negative')
    }
  }
}

/**
 * Combine BM25 and vector search results
 */
export function combineSearchResults(
  vectorResults: any[],
  bm25Results: BM25SearchResult[],
  bm25Weight: number = 0.3
): any[] {
  const combinedResults = new Map<string, any>()
  
  // Add vector results
  vectorResults.forEach(result => {
    combinedResults.set(result.id, {
      ...result,
      combinedScore: result.score * (1 - bm25Weight),
      vectorScore: result.score,
      bm25Score: 0
    })
  })
  
  // Add or update with BM25 results
  bm25Results.forEach(result => {
    const existing = combinedResults.get(result.id)
    if (existing) {
      // Combine scores
      existing.combinedScore = (existing.vectorScore * (1 - bm25Weight)) + (result.bm25Score * bm25Weight)
      existing.bm25Score = result.bm25Score
      existing.matchedTerms = result.matchedTerms
      existing.fieldScores = result.fieldScores
    } else {
      // Add new result
      combinedResults.set(result.id, {
        ...result,
        combinedScore: result.bm25Score * bm25Weight,
        vectorScore: 0,
        bm25Score: result.bm25Score
      })
    }
  })
  
  // Convert to array and sort by combined score
  return Array.from(combinedResults.values())
    .sort((a, b) => b.combinedScore - a.combinedScore)
}
