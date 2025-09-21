import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { 
  getAIProviderConfig, 
  validateAIProviderConfig, 
  getAvailableProviders,
  switchAIProvider 
} from '@/lib/config/ai-provider'

// Validation schema for switching providers
const switchProviderSchema = z.object({
  provider: z.enum(['openai', 'google'])
})

/**
 * GET /api/config/ai-provider
 * Get current AI provider configuration and status
 */
export async function GET() {
  try {
    const config = getAIProviderConfig()
    const validation = validateAIProviderConfig()
    const availableProviders = getAvailableProviders()

    return NextResponse.json({
      success: true,
      config: {
        provider: config.provider,
        model: config.model,
        dimensions: config.dimensions,
        maxTokens: config.maxTokens,
        supportsBatch: config.supportsBatch
      },
      validation,
      availableProviders
    })
  } catch (error) {
    console.error('Error getting AI provider config:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/config/ai-provider
 * Switch AI provider
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validatedData = switchProviderSchema.parse(body)
    const { provider } = validatedData

    const result = switchAIProvider(provider)

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        currentProvider: provider
      })
    } else {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      )
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }
    
    console.error('Error switching AI provider:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}
