/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { 
  getRerankerConfig, 
  updateRerankerConfig,
  validateRerankerConfig
} from '@/lib/services/reranker'

// Validation schema for reranker configuration
const rerankerConfigSchema = z.object({
  enabled: z.boolean().optional(),
  method: z.enum(['cross-encoder', 'bm25-boost', 'hybrid-score', 'custom']).optional(),
  model: z.string().optional(),
  topK: z.number().min(1).max(1000).optional(),
  boostFactors: z.object({
    recency: z.number().min(0).max(1).default(0),
    popularity: z.number().min(0).max(1).default(0),
    contentLength: z.number().min(0).max(1).default(0),
    metadataRichness: z.number().min(0).max(1).default(0)
  }).partial().optional(),
  customWeights: z.object({
    similarity: z.number().min(0).max(1).default(1),
    keywordMatch: z.number().min(0).max(1).default(1),
    titleMatch: z.number().min(0).max(1).default(1),
    contentMatch: z.number().min(0).max(1).default(1)
  }).partial().optional()
})

/**
 * GET /api/config/reranker
 * Get current reranker configuration
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId')
    
    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'Tenant ID is required' },
        { status: 400 }
      )
    }
    
    const config = await getRerankerConfig(tenantId)
    
    return NextResponse.json({
      success: true,
      config
    })
    
  } catch (error) {
    console.error('Reranker config API error:', error)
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
 * POST /api/config/reranker
 * Update reranker configuration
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
    
    const validatedConfig = rerankerConfigSchema.parse(config)
    const normalizedConfig = {
      ...validatedConfig,
      boostFactors: validatedConfig.boostFactors
        ? {
            recency: validatedConfig.boostFactors.recency ?? 0,
            popularity: validatedConfig.boostFactors.popularity ?? 0,
            contentLength: validatedConfig.boostFactors.contentLength ?? 0,
            metadataRichness: validatedConfig.boostFactors.metadataRichness ?? 0,
          }
        : undefined,
      customWeights: validatedConfig.customWeights
        ? {
            similarity: validatedConfig.customWeights.similarity ?? 1,
            keywordMatch: validatedConfig.customWeights.keywordMatch ?? 1,
            titleMatch: validatedConfig.customWeights.titleMatch ?? 1,
            contentMatch: validatedConfig.customWeights.contentMatch ?? 1,
          }
        : undefined,
    }
    const updatedConfig = await updateRerankerConfig(tenantId, normalizedConfig)
    
    return NextResponse.json({
      success: true,
      config: updatedConfig,
      message: 'Reranker configuration updated successfully'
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
    
    console.error('Reranker config update error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Update failed' 
      },
      { status: 500 }
    )
  }
}
