/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { 
  getBM25Config, 
  updateBM25Config,
  validateBM25Config
} from '@/lib/services/bm25-search'

// Validation schema for BM25 configuration
const bm25ConfigSchema = z.object({
  enabled: z.boolean().optional(),
  k1: z.number().min(0).max(3).optional(),
  b: z.number().min(0).max(1).optional(),
  weight: z.number().min(0).max(1).optional(),
  minTermFreq: z.number().min(1).optional(),
  maxTerms: z.number().min(1).max(1000).optional(),
  boostFields: z.object({
    title: z.number().min(0).default(1),
    content: z.number().min(0).default(1),
    metadata: z.number().min(0).default(1)
  }).partial().optional()
})

/**
 * GET /api/config/bm25
 * Get current BM25 configuration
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
    
    const config = await getBM25Config(tenantId)
    
    return NextResponse.json({
      success: true,
      config
    })
    
  } catch (error) {
    console.error('BM25 config API error:', error)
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
 * POST /api/config/bm25
 * Update BM25 configuration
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
    
    const validatedConfig = bm25ConfigSchema.parse(config)
    const normalizedConfig = {
      ...validatedConfig,
      boostFields: validatedConfig.boostFields
        ? {
            title: validatedConfig.boostFields.title ?? 1,
            content: validatedConfig.boostFields.content ?? 1,
            metadata: validatedConfig.boostFields.metadata ?? 1,
          }
        : undefined,
    }
    const updatedConfig = await updateBM25Config(tenantId, normalizedConfig)
    
    return NextResponse.json({
      success: true,
      config: updatedConfig,
      message: 'BM25 configuration updated successfully'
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
    
    console.error('BM25 config update error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Update failed' 
      },
      { status: 500 }
    )
  }
}
