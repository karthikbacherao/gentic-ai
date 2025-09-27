import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { 
  getIndexingConfig, 
  updateIndexingConfig, 
  getRecommendedConfig,
  analyzeContentForIndexing,
  getIndexingMetrics
} from '@/lib/services/indexing-config'

// Validation schema for indexing configuration
const indexingConfigSchema = z.object({
  // Chunking parameters
  chunkSize: z.number().min(100).max(7500).optional(),
  chunkOverlap: z.number().min(0).max(1000).optional(),
  separators: z.array(z.string()).optional(),
  
  // Content filtering
  minChunkLength: z.number().min(10).max(1000).optional(),
  maxChunkLength: z.number().min(100).max(10000).optional(),
  removeHtml: z.boolean().optional(),
  removeMarkdown: z.boolean().optional(),
  
  // Metadata extraction
  extractTitle: z.boolean().optional(),
  extractDescription: z.boolean().optional(),
  extractKeywords: z.boolean().optional(),
  extractHeaders: z.boolean().optional(),
  
  // Quality filters
  minWordCount: z.number().min(1).max(100).optional(),
  maxWordCount: z.number().min(10).max(2000).optional(),
  removeEmptyChunks: z.boolean().optional(),
  removeDuplicateChunks: z.boolean().optional(),
  
  // Language processing
  language: z.string().length(2).optional(),
  detectLanguage: z.boolean().optional(),
  
  // Advanced options
  preserveFormatting: z.boolean().optional(),
  extractLinks: z.boolean().optional(),
  extractImages: z.boolean().optional(),
  extractTables: z.boolean().optional()
})

/**
 * GET /api/config/indexing
 * Get current indexing configuration
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId')
    const action = searchParams.get('action') || 'config'
    
    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'Tenant ID is required' },
        { status: 400 }
      )
    }
    
    switch (action) {
      case 'config':
        const config = await getIndexingConfig(tenantId)
        return NextResponse.json({
          success: true,
          config
        })
      
      case 'recommendations':
        const contentType = searchParams.get('contentType') as 'webpage' | 'document' | 'article' | 'technical' | null
        if (!contentType) {
          return NextResponse.json(
            { success: false, error: 'Content type is required for recommendations' },
            { status: 400 }
          )
        }
        
        const recommendedConfig = getRecommendedConfig(contentType)
        return NextResponse.json({
          success: true,
          recommendedConfig,
          contentType
        })
      
      case 'analyze':
        const content = searchParams.get('content')
        if (!content) {
          return NextResponse.json(
            { success: false, error: 'Content is required for analysis' },
            { status: 400 }
          )
        }
        
        const analysis = analyzeContentForIndexing(content)
        return NextResponse.json({
          success: true,
          analysis
        })
      
      case 'metrics':
        const timeRange = searchParams.get('timeRange')
        let metricsTimeRange
        if (timeRange) {
          const [start, end] = timeRange.split(',')
          metricsTimeRange = {
            start: new Date(start),
            end: new Date(end)
          }
        }
        
        const metrics = await getIndexingMetrics(tenantId, metricsTimeRange)
        return NextResponse.json({
          success: true,
          metrics
        })
      
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
    }
    
  } catch (error) {
    console.error('Indexing config API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Request failed' 
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/config/indexing
 * Update indexing configuration
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { tenantId, config } = body
    
    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'Tenant ID is required' },
        { status: 400 }
      )
    }
    
    const validatedConfig = indexingConfigSchema.parse(config)
    const updatedConfig = await updateIndexingConfig(tenantId, validatedConfig)
    
    return NextResponse.json({
      success: true,
      config: updatedConfig,
      message: 'Indexing configuration updated successfully'
    })
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation error', 
          details: error.issues 
        },
        { status: 400 }
      )
    }
    
    console.error('Indexing config update error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Update failed' 
      },
      { status: 500 }
    )
  }
}
