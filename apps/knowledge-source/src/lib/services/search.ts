/**
 * Vector Search Service
 * Provides configurable vector search capabilities with multiple ranking and filtering options
 */

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { supabase } from '@/lib/supabase'
import { db } from '@/lib/db'
import { createEmbedding } from '@/lib/services/embeddings'
import { rerankResults, getRerankerConfig, RerankerConfig } from './reranker'
import { searchWithBM25, getBM25Config, combineSearchResults, BM25Config } from './bm25-search'

export interface SearchConfig {
  // Search parameters
  query: string
  limit?: number
  threshold?: number
  tenantId: string
  
  // Filtering options
  websiteIds?: string[]
  urlIds?: string[]
  providers?: string[]
  dateRange?: {
    start: Date
    end: Date
  }
  
  // Ranking and scoring
  rankingMethod?: 'similarity' | 'hybrid' | 'relevance'
  boostRecent?: boolean
  boostPopular?: boolean
  
  // Chunk-level filtering
  minChunkLength?: number
  maxChunkLength?: number
  excludeMetadata?: string[]
  
  // Advanced options
  includeMetadata?: boolean
  includeContent?: boolean
  groupByUrl?: boolean
  
  // Reranker options
  enableReranker?: boolean
  rerankerConfig?: Partial<RerankerConfig>
  
  // BM25 options
  enableBM25?: boolean
  bm25Config?: Partial<BM25Config>
  bm25Weight?: number
}

export interface SearchResult {
  id: string
  content: string
  metadata: any
  score: number
  url: string
  websiteId: string
  urlId: string
  provider: string
  createdAt: string
  updatedAt: string
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
  query: string
  config: SearchConfig
  executionTime: number
  provider: string
}

/**
 * Perform vector similarity search with configurable parameters
 */
export async function searchDocuments(config: SearchConfig): Promise<SearchResponse> {
  const startTime = Date.now()
  
  try {
    // Validate configuration
    validateSearchConfig(config)
    
    // Get reranker and BM25 configurations
    const rerankerConfig = await getRerankerConfig(config.tenantId)
    const bm25Config = await getBM25Config(config.tenantId)
    
    // Override with search config if provided
    if (config.enableReranker !== undefined) {
      rerankerConfig.enabled = config.enableReranker
    }
    if (config.rerankerConfig) {
      Object.assign(rerankerConfig, config.rerankerConfig)
    }
    
    if (config.enableBM25 !== undefined) {
      bm25Config.enabled = config.enableBM25
    }
    if (config.bm25Config) {
      Object.assign(bm25Config, config.bm25Config)
    }
    
    // Create embedding for the query
    const queryEmbedding = await createEmbedding(config.query, {
      role: `query`,
      queryTask: `search result`,
    })
    
    // Build the search query
    if (!supabase) {
      throw new Error('Supabase not configured')
    }
    let query = supabase
      .from('AskbDocument')
      .select(`
        id,
        content,
        metadata,
        embedding,
        "tenantId",
        "urlId",
        "websiteId",
        provider,
        "createdAt",
        "updatedAt",
        "AskbDiscoveredUrl"!inner(url),
        "AskbWebsite"!inner(url)
      `)
      .eq('tenantId', config.tenantId)
    
    // Apply filters
    if (config.websiteIds && config.websiteIds.length > 0) {
      query = query.in('websiteId', config.websiteIds)
    }
    
    if (config.urlIds && config.urlIds.length > 0) {
      query = query.in('urlId', config.urlIds)
    }
    
    if (config.providers && config.providers.length > 0) {
      query = query.in('provider', config.providers)
    }
    
    if (config.dateRange) {
      query = query
        .gte('createdAt', config.dateRange.start.toISOString())
        .lte('createdAt', config.dateRange.end.toISOString())
    }
    
    // Apply chunk-level filters
    if (config.minChunkLength) {
      query = query.gte('content.length', config.minChunkLength)
    }
    
    if (config.maxChunkLength) {
      query = query.lte('content.length', config.maxChunkLength)
    }
    
    // Execute the query
    const { data: documents, error } = await query
    
    if (error) {
      // Fallback to Prisma if Supabase permission denied
      if (error.message.includes('permission denied')) {
        console.warn('Supabase permission denied, falling back to Prisma search')
        return await searchWithPrisma(config, queryEmbedding, rerankerConfig, bm25Config, startTime)
      }
      throw new Error(`Database query failed: ${error.message}`)
    }
    
    if (!documents || documents.length === 0) {
      return {
        results: [],
        total: 0,
        query: config.query,
        config,
        executionTime: Date.now() - startTime,
        provider: queryEmbedding.provider
      }
    }
    
    // Calculate similarity scores
    const resultsWithScores = documents.map(doc => {
      const similarity = calculateSimilarity(queryEmbedding.embedding, doc.embedding)
      let score = similarity
      
      // Apply ranking methods
      if (config.rankingMethod === 'hybrid') {
        score = calculateHybridScore(doc, similarity, config)
      } else if (config.rankingMethod === 'relevance') {
        score = calculateRelevanceScore(doc, similarity, config)
      }
      
      // Apply boosts
      if (config.boostRecent) {
        score *= calculateRecencyBoost(doc.createdAt)
      }
      
      if (config.boostPopular) {
        score *= calculatePopularityBoost(doc)
      }
      
      return {
        id: doc.id,
        content: config.includeContent ? doc.content : doc.content.substring(0, 200) + '...',
        metadata: config.includeMetadata ? doc.metadata : undefined,
        score,
        url: Array.isArray((doc as any).AskbDiscoveredUrl) ? (doc as any).AskbDiscoveredUrl[0]?.url ?? '' : (doc as any).AskbDiscoveredUrl?.url ?? '',
        websiteId: doc.websiteId,
        urlId: doc.urlId,
        provider: doc.provider,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt
      }
    })
    
    // Filter by threshold
    const threshold = config.threshold || 0.7
    const filteredResults = resultsWithScores.filter(result => result.score >= threshold)
    
    // Sort by score
    filteredResults.sort((a, b) => b.score - a.score)
    
    // Apply limit
    const limit = config.limit || 10
    const limitedResults = filteredResults.slice(0, limit)
    
    // Group by URL if requested
    let finalResults = config.groupByUrl ? groupResultsByUrl(limitedResults) : limitedResults
    
    // Perform BM25 search if enabled
    let bm25Results: any[] = []
    if (bm25Config.enabled) {
      try {
        const bm25Response = await searchWithBM25(
          config.query,
          config.tenantId,
          bm25Config,
          config.limit || 10,
          config.websiteIds
        )
        bm25Results = bm25Response.results
        
        // Combine BM25 and vector results
        const bm25Weight = config.bm25Weight || bm25Config.weight
        finalResults = combineSearchResults(finalResults, bm25Results, bm25Weight)
      } catch (error) {
        console.warn('BM25 search failed, continuing with vector results:', error)
      }
    }
    
    // Apply reranking if enabled
    if (rerankerConfig.enabled) {
      try {
        finalResults = await rerankResults(finalResults, config.query, rerankerConfig)
      } catch (error) {
        console.warn('Reranking failed, continuing with original results:', error)
      }
    }
    
    return {
      results: finalResults,
      total: filteredResults.length,
      query: config.query,
      config,
      executionTime: Date.now() - startTime,
      provider: queryEmbedding.provider
    }
    
  } catch (error) {
    console.error('Search error:', error)
    throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function calculateSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error('Vector dimensions must match')
  }
  
  let dotProduct = 0
  let normA = 0
  let normB = 0
  
  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i]
    normA += vectorA[i] * vectorA[i]
    normB += vectorB[i] * vectorB[i]
  }
  
  normA = Math.sqrt(normA)
  normB = Math.sqrt(normB)
  
  if (normA === 0 || normB === 0) {
    return 0
  }
  
  return dotProduct / (normA * normB)
}

/**
 * Calculate hybrid score combining similarity with other factors
 */
function calculateHybridScore(doc: any, similarity: number, config: SearchConfig): number {
  let score = similarity
  
  // Boost based on content length (longer content might be more comprehensive)
  const contentLength = doc.content.length
  const lengthBoost = Math.min(contentLength / 1000, 2) // Cap at 2x boost
  score *= (1 + lengthBoost * 0.1)
  
  // Boost based on metadata richness
  if (doc.metadata && typeof doc.metadata === 'object') {
    const metadataKeys = Object.keys(doc.metadata).length
    score *= (1 + metadataKeys * 0.05)
  }
  
  return score
}

/**
 * Calculate relevance score based on keyword matching
 */
function calculateRelevanceScore(doc: any, similarity: number, config: SearchConfig): number {
  const query = config.query.toLowerCase()
  const content = doc.content.toLowerCase()
  
  // Count keyword matches
  const queryWords = query.split(/\s+/).filter(word => word.length > 2)
  let keywordMatches = 0
  
  for (const word of queryWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi')
    const matches = content.match(regex)
    if (matches) {
      keywordMatches += matches.length
    }
  }
  
  // Combine similarity with keyword relevance
  const keywordScore = Math.min(keywordMatches / queryWords.length, 1)
  return (similarity * 0.7) + (keywordScore * 0.3)
}

/**
 * Calculate recency boost factor
 */
function calculateRecencyBoost(createdAt: string): number {
  const now = new Date()
  const created = new Date(createdAt)
  const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
  
  // Boost decreases over time, max boost for content less than 7 days old
  return Math.max(1, 2 - (daysDiff / 30))
}

/**
 * Calculate popularity boost factor (placeholder implementation)
 */
function calculatePopularityBoost(doc: any): number {
  // This could be enhanced with actual popularity metrics
  // For now, return a base boost
  return 1.1
}

/**
 * Group results by URL to avoid duplicate content from the same page
 */
function groupResultsByUrl(results: SearchResult[]): SearchResult[] {
  const urlGroups = new Map<string, SearchResult[]>()
  
  for (const result of results) {
    if (!urlGroups.has(result.url)) {
      urlGroups.set(result.url, [])
    }
    urlGroups.get(result.url)!.push(result)
  }
  
  // Return the highest scoring result from each URL
  const groupedResults: SearchResult[] = []
  for (const [url, urlResults] of Array.from(urlGroups.entries())) {
    const bestResult = urlResults.reduce((best: SearchResult, current: SearchResult) => 
      current.score > best.score ? current : best
    )
    groupedResults.push(bestResult)
  }
  
  return groupedResults.sort((a, b) => b.score - a.score)
}

/**
 * Validate search configuration
 */
function validateSearchConfig(config: SearchConfig): void {
  if (!config.query || config.query.trim().length === 0) {
    throw new Error('Query cannot be empty')
  }
  
  if (!config.tenantId) {
    throw new Error('Tenant ID is required')
  }
  
  if (config.limit && (config.limit < 1 || config.limit > 100)) {
    throw new Error('Limit must be between 1 and 100')
  }
  
  if (config.threshold && (config.threshold < 0 || config.threshold > 1)) {
    throw new Error('Threshold must be between 0 and 1')
  }
  
  if (config.dateRange && config.dateRange.start > config.dateRange.end) {
    throw new Error('Start date must be before end date')
  }
}

/**
 * Get search suggestions based on existing content
 */
export async function getSearchSuggestions(tenantId: string, query: string, limit: number = 5): Promise<string[]> {
  try {
    if (!supabase) {
      throw new Error('Supabase not configured')
    }
    const { data, error } = await supabase
      .from('AskbDocument')
      .select('content, metadata')
      .eq('tenantId', tenantId)
      .ilike('content', `%${query}%`)
      .limit(limit * 2) // Get more to filter and select best
    
    if (error) {
      throw new Error(`Failed to get suggestions: ${error.message}`)
    }
    
    if (!data || data.length === 0) {
      return []
    }
    
    // Extract potential suggestions from content
    const suggestions = new Set<string>()
    const queryLower = query.toLowerCase()
    
    for (const doc of data) {
      const content = doc.content.toLowerCase()
      const words = content.split(/\s+/)
      
      for (let i = 0; i < words.length; i++) {
        if (words[i].includes(queryLower) && words[i].length > query.length) {
          suggestions.add(words[i])
        }
      }
    }
    
    return Array.from(suggestions).slice(0, limit)
    
  } catch (error) {
    console.error('Error getting search suggestions:', error)
    return []
  }
}

/**
 * Get search analytics and statistics
 */
export async function getSearchAnalytics(tenantId: string, timeRange?: { start: Date; end: Date }) {
  try {
    // First attempt: Supabase (if configured with service role key)
    try {
      if (!supabase) {
        throw new Error('Supabase not configured')
      }
      let query = supabase
        .from('AskbDocument')
        .select('id, "createdAt", provider, "websiteId", "urlId"')
        .eq('tenantId', tenantId)

      if (timeRange) {
        query = query
          .gte('createdAt', timeRange.start.toISOString())
          .lte('createdAt', timeRange.end.toISOString())
      }

      const { data, error } = await query
      if (error) throw error

      if (!data) {
        return {
          totalDocuments: 0,
          documentsByProvider: {},
          documentsByWebsite: {},
          recentActivity: []
        }
      }

      // Calculate statistics from Supabase results
      const totalDocuments = data.length
      const documentsByProvider: Record<string, number> = {}
      const documentsByWebsite: Record<string, number> = {}

      for (const doc of data as any[]) {
        documentsByProvider[doc.provider] = (documentsByProvider[doc.provider] || 0) + 1
        documentsByWebsite[doc.websiteId] = (documentsByWebsite[doc.websiteId] || 0) + 1
      }

      const recentActivity = (data as any[])
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10)
        .map(doc => ({
          id: doc.id,
          websiteId: doc.websiteId,
          urlId: doc.urlId,
          provider: doc.provider,
          createdAt: doc.createdAt
        }))

      return { totalDocuments, documentsByProvider, documentsByWebsite, recentActivity }
    } catch (e) {
      // Fall back to Prisma if Supabase denies access (e.g., wrong key/RLS)
    }

    // Fallback: Prisma
    const prismaWhere: any = { tenantId }
    if (timeRange) {
      prismaWhere.createdAt = {
        gte: timeRange.start,
        lte: timeRange.end,
      }
    }

    const docs = await db.askbDocument.findMany({
      where: prismaWhere,
      select: { id: true, createdAt: true, provider: true, websiteId: true, urlId: true },
    })

    if (!docs || docs.length === 0) {
      return {
        totalDocuments: 0,
        documentsByProvider: {},
        documentsByWebsite: {},
        recentActivity: []
      }
    }

    // Calculate statistics from Prisma results
    const totalDocuments = docs.length
    const documentsByProvider: Record<string, number> = {}
    const documentsByWebsite: Record<string, number> = {}

    for (const doc of docs) {
      documentsByProvider[doc.provider ?? 'unknown'] = (documentsByProvider[doc.provider ?? 'unknown'] || 0) + 1
      documentsByWebsite[doc.websiteId] = (documentsByWebsite[doc.websiteId] || 0) + 1
    }

    const recentActivity = docs
      .sort((a, b) => a.createdAt > b.createdAt ? -1 : 1)
      .slice(0, 10)
      .map(doc => ({
        id: doc.id,
        websiteId: doc.websiteId,
        urlId: doc.urlId,
        provider: doc.provider ?? 'unknown',
        createdAt: doc.createdAt.toISOString()
      }))
    
    return {
      totalDocuments,
      documentsByProvider,
      documentsByWebsite,
      recentActivity
    }
    
  } catch (error) {
    console.error('Error getting search analytics:', error)
    throw new Error(`Failed to get analytics: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Prisma fallback for search when Supabase permissions are denied
 */
async function searchWithPrisma(
  config: SearchConfig, 
  queryEmbedding: { embedding: number[], provider: string },
  rerankerConfig: RerankerConfig,
  bm25Config: BM25Config,
  startTime: number
): Promise<SearchResponse> {
  try {
    // Build Prisma query
    const whereClause: any = {
      tenantId: config.tenantId
      // Note: We'll filter out documents without embeddings after fetching
    }

    // Apply filters
    if (config.websiteIds && config.websiteIds.length > 0) {
      whereClause.websiteId = { in: config.websiteIds }
    }

    if (config.urlIds && config.urlIds.length > 0) {
      whereClause.urlId = { in: config.urlIds }
    }

    if (config.providers && config.providers.length > 0) {
      whereClause.provider = { in: config.providers }
    }

    if (config.dateRange) {
      whereClause.createdAt = {
        gte: config.dateRange.start,
        lte: config.dateRange.end
      }
    }

    // Get documents with relations
    const allDocuments = await db.askbDocument.findMany({
      where: whereClause,
      include: {
        url: {
          select: { url: true }
        },
        website: {
          select: { url: true }
        }
      },
      take: (config.limit || 10) * 3 // Get more for filtering
    })

    // Filter out documents without embeddings
    const documents = allDocuments.filter(doc => 
      doc.embedding && 
      Array.isArray(doc.embedding) && 
      doc.embedding.length > 0
    )

    if (!documents || documents.length === 0) {
      return {
        results: [],
        total: 0,
        query: config.query,
        config,
        executionTime: Date.now() - startTime,
        provider: queryEmbedding.provider
      }
    }

    // Calculate similarity scores
    const resultsWithScores = documents.map(doc => {
      const similarity = calculateSimilarity(queryEmbedding.embedding, doc.embedding)
      let score = similarity
      
      // Apply ranking methods
      if (config.rankingMethod === 'hybrid') {
        score = calculateHybridScore(doc, similarity, config)
      }
      
      return {
        ...doc,
        similarity,
        score
      }
    })

    // Sort by score and apply threshold
    let filteredResults = resultsWithScores
      .filter(result => result.score >= (config.threshold || 0.5))
      .sort((a, b) => b.score - a.score)
      .slice(0, config.limit || 10)

    // Apply reranking if enabled
    if (rerankerConfig.enabled && filteredResults.length > 0) {
      filteredResults = (await rerankResults(filteredResults as any, config.query, rerankerConfig)) as any
    }

    // Apply BM25 hybrid search if enabled
    if (bm25Config.enabled && filteredResults.length > 0) {
      const bm25Results = await searchWithBM25(config.query, config.tenantId, bm25Config)
      filteredResults = combineSearchResults(filteredResults, bm25Results as any, 0.3)
    }

    return {
      results: filteredResults.map(result => ({
        id: result.id,
        content: result.content,
        metadata: result.metadata,
        score: result.score,
        similarity: result.similarity,
        url: typeof result.url === 'string' ? result.url : result.url?.url || '',
        websiteUrl: typeof result.website === 'string' ? result.website : result.website?.url || '',
        provider: result.provider || '',
        createdAt: result.createdAt.toISOString(),
        updatedAt: result.updatedAt.toISOString(),
        websiteId: (result as any).websiteId || '',
        urlId: (result as any).urlId || ''
      })),
      total: filteredResults.length,
      query: config.query,
      config,
      executionTime: Date.now() - startTime,
      provider: queryEmbedding.provider
    }

  } catch (error) {
    console.error('Error in Prisma search fallback:', error)
    throw new Error(`Prisma search failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
