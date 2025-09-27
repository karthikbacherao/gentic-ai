/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Indexing Configuration Service
 * Manages configurable parameters for content indexing and chunking
 */

export interface IndexingConfig {
  // Chunking parameters
  chunkSize: number
  chunkOverlap: number
  separators: string[]
  
  // Content filtering
  minChunkLength: number
  maxChunkLength: number
  removeHtml: boolean
  removeMarkdown: boolean
  
  // Metadata extraction
  extractTitle: boolean
  extractDescription: boolean
  extractKeywords: boolean
  extractHeaders: boolean
  
  // Quality filters
  minWordCount: number
  maxWordCount: number
  removeEmptyChunks: boolean
  removeDuplicateChunks: boolean
  
  // Language processing
  language: string
  detectLanguage: boolean
  
  // Advanced options
  preserveFormatting: boolean
  extractLinks: boolean
  extractImages: boolean
  extractTables: boolean
}

export interface IndexingStats {
  totalChunks: number
  averageChunkSize: number
  chunksBySize: Record<string, number>
  processingTime: number
  errors: string[]
}

/**
 * Default indexing configuration
 */
export const DEFAULT_INDEXING_CONFIG: IndexingConfig = {
  // Chunking parameters
  chunkSize: 6000,
  chunkOverlap: 600,
  separators: ['\n\n', '\n', ' ', ''],
  
  // Content filtering
  minChunkLength: 50,
  maxChunkLength: 7500,
  removeHtml: true,
  removeMarkdown: false,
  
  // Metadata extraction
  extractTitle: true,
  extractDescription: true,
  extractKeywords: true,
  extractHeaders: true,
  
  // Quality filters
  minWordCount: 10,
  maxWordCount: 1500,
  removeEmptyChunks: true,
  removeDuplicateChunks: true,
  
  // Language processing
  language: 'en',
  detectLanguage: true,
  
  // Advanced options
  preserveFormatting: false,
  extractLinks: true,
  extractImages: true,
  extractTables: true
}

/**
 * Get indexing configuration from environment or database
 */
export async function getIndexingConfig(tenantId: string): Promise<IndexingConfig> {
  // For now, return default config
  // In a real implementation, this would fetch from database
  return {
    ...DEFAULT_INDEXING_CONFIG,
    // Override with environment variables if set
    chunkSize: parseInt(process.env.INDEXING_CHUNK_SIZE || '6000'),
    chunkOverlap: parseInt(process.env.INDEXING_CHUNK_OVERLAP || '600'),
    minChunkLength: parseInt(process.env.INDEXING_MIN_CHUNK_LENGTH || '50'),
    maxChunkLength: parseInt(process.env.INDEXING_MAX_CHUNK_LENGTH || '7500'),
    language: process.env.INDEXING_LANGUAGE || 'en'
  }
}

/**
 * Update indexing configuration
 */
export async function updateIndexingConfig(tenantId: string, config: Partial<IndexingConfig>): Promise<IndexingConfig> {
  // In a real implementation, this would save to database
  const currentConfig = await getIndexingConfig(tenantId)
  const updatedConfig = { ...currentConfig, ...config }
  
  // Validate configuration
  validateIndexingConfig(updatedConfig)
  
  return updatedConfig
}

/**
 * Validate indexing configuration
 */
export function validateIndexingConfig(config: IndexingConfig): void {
  if (config.chunkSize < 100 || config.chunkSize > 5000) {
    throw new Error('Chunk size must be between 100 and 5000 characters')
  }
  
  if (config.chunkOverlap < 0 || config.chunkOverlap >= config.chunkSize) {
    throw new Error('Chunk overlap must be between 0 and chunk size')
  }
  
  if (config.minChunkLength < 10 || config.minChunkLength > config.maxChunkLength) {
    throw new Error('Min chunk length must be between 10 and max chunk length')
  }
  
  if (config.maxChunkLength < config.minChunkLength || config.maxChunkLength > 10000) {
    throw new Error('Max chunk length must be between min chunk length and 10000')
  }
  
  if (config.minWordCount < 1 || config.minWordCount > config.maxWordCount) {
    throw new Error('Min word count must be between 1 and max word count')
  }
  
  if (config.maxWordCount < config.minWordCount || config.maxWordCount > 2000) {
    throw new Error('Max word count must be between min word count and 2000')
  }
  
  if (!config.separators || config.separators.length === 0) {
    throw new Error('At least one separator must be specified')
  }
  
  if (!config.language || config.language.length !== 2) {
    throw new Error('Language must be a 2-character code')
  }
}

/**
 * Get recommended configuration based on content type
 */
export function getRecommendedConfig(contentType: 'webpage' | 'document' | 'article' | 'technical'): IndexingConfig {
  const baseConfig = { ...DEFAULT_INDEXING_CONFIG }
  
  switch (contentType) {
    case 'webpage':
      return {
        ...baseConfig,
        chunkSize: 800,
        chunkOverlap: 150,
        removeHtml: true,
        extractLinks: true,
        extractImages: true
      }
    
    case 'document':
      return {
        ...baseConfig,
        chunkSize: 1200,
        chunkOverlap: 250,
        removeHtml: false,
        preserveFormatting: true,
        extractTables: true
      }
    
    case 'article':
      return {
        ...baseConfig,
        chunkSize: 1000,
        chunkOverlap: 200,
        extractHeaders: true,
        extractKeywords: true,
        removeMarkdown: false
      }
    
    case 'technical':
      return {
        ...baseConfig,
        chunkSize: 1500,
        chunkOverlap: 300,
        preserveFormatting: true,
        extractTables: true,
        extractLinks: true,
        minChunkLength: 100
      }
    
    default:
      return baseConfig
  }
}

/**
 * Calculate optimal chunk size based on content analysis
 */
export function calculateOptimalChunkSize(content: string, targetChunks: number = 10): number {
  const contentLength = content.length
  const optimalSize = Math.floor(contentLength / targetChunks)
  
  // Ensure it's within reasonable bounds
  return Math.max(200, Math.min(optimalSize, 7500))
}

/**
 * Analyze content and suggest configuration improvements
 */
export function analyzeContentForIndexing(content: string): {
  suggestedChunkSize: number
  suggestedOverlap: number
  contentType: string
  recommendations: string[]
} {
  const contentLength = content.length
  const wordCount = content.split(/\s+/).length
  const paragraphCount = content.split(/\n\s*\n/).length
  const hasHtml = /<[^>]+>/.test(content)
  const hasMarkdown = /[#*_`\[\]]/.test(content)
  const hasTables = /\|.*\|/.test(content)
  const hasCode = /```|`[^`]+`/.test(content)
  
  // Determine content type
  let contentType = 'webpage'
  if (hasCode && hasTables) {
    contentType = 'technical'
  } else if (hasMarkdown && !hasHtml) {
    contentType = 'document'
  } else if (paragraphCount > 5 && wordCount > 500) {
    contentType = 'article'
  }
  
  // Calculate suggested chunk size
  const suggestedChunkSize = calculateOptimalChunkSize(content)
  const suggestedOverlap = Math.floor(suggestedChunkSize * 0.2)
  
  // Generate recommendations
  const recommendations: string[] = []
  
  if (contentLength < 1000) {
    recommendations.push('Content is very short, consider reducing chunk size')
  } else if (contentLength > 50000) {
    recommendations.push('Content is very long, consider increasing chunk size')
  }
  
  if (hasHtml) {
    recommendations.push('HTML detected, enable HTML removal for better text extraction')
  }
  
  if (hasTables) {
    recommendations.push('Tables detected, enable table extraction for better structure')
  }
  
  if (hasCode) {
    recommendations.push('Code detected, consider preserving formatting')
  }
  
  if (wordCount < 100) {
    recommendations.push('Low word count, consider adjusting minimum chunk length')
  }
  
  return {
    suggestedChunkSize,
    suggestedOverlap,
    contentType,
    recommendations
  }
}

/**
 * Get indexing performance metrics
 */
export async function getIndexingMetrics(tenantId: string, timeRange?: { start: Date; end: Date }) {
  // This would typically query the database for actual metrics
  // For now, return mock data
  return {
    totalDocuments: 0,
    averageChunkSize: 0,
    processingTime: 0,
    errorRate: 0,
    successRate: 0,
    chunksPerDocument: 0
  }
}
