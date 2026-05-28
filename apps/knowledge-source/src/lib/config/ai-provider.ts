/**
 * AI Provider Configuration Utility
 * Manages configuration for different AI providers used in the knowledge service
 */

import {
  EmbeddingProvider,
  resolveGoogleEmbeddingModel,
} from '@/lib/services/embeddings'
import { isGeminiEmbedding2Model } from '@/lib/services/gemini-embedding-2'
import { isVertexAIModeEnabled, validateVertexEnv } from '@/lib/services/google-genai-client'

export interface AIProviderConfig {
  provider: EmbeddingProvider
  apiKey: string
  model: string
  dimensions: number
  maxTokens: number
  supportsBatch: boolean
}

/**
 * Get the configuration for the current AI provider
 * @returns AI provider configuration
 */
export function getAIProviderConfig(): AIProviderConfig {
  const provider = process.env.EMBEDDING_PROVIDER?.toLowerCase() as EmbeddingProvider
  
  // Auto-detect provider if not explicitly set
  const detectedProvider = provider && ['openai', 'google'].includes(provider) 
    ? provider 
    : detectProvider()

  switch (detectedProvider) {
    case 'openai':
      return {
        provider: 'openai',
        apiKey: process.env.OPENAI_API_KEY!,
        model: 'text-embedding-3-small',
        dimensions: 1536,
        maxTokens: 8192,
        supportsBatch: true
      }
    
    case 'google': {
      const model = resolveGoogleEmbeddingModel()
      return {
        provider: 'google',
        apiKey: process.env.GOOGLE_AI_API_KEY!,
        model,
        dimensions: isGeminiEmbedding2Model(model) ? 3072 : 768,
        maxTokens: 8192,
        supportsBatch: false,
      }
    }
    
    default:
      throw new Error(`Unsupported AI provider: ${detectedProvider}`)
  }
}

/**
 * Auto-detect the AI provider based on available API keys
 * @returns Detected provider or throws error if none available
 */
function detectProvider(): EmbeddingProvider {
  const hasOpenAI = !!process.env.OPENAI_API_KEY
  const hasGoogle = !!process.env.GOOGLE_AI_API_KEY || isVertexAIModeEnabled()

  if (hasOpenAI && hasGoogle) {
    // Default to OpenAI when both are available
    return 'openai'
  } else if (hasOpenAI) {
    return 'openai'
  } else if (hasGoogle) {
    return 'google'
  } else {
    throw new Error('No AI provider configured. Please set OPENAI_API_KEY or GOOGLE_AI_API_KEY')
  }
}

/**
 * Validate AI provider configuration
 * @returns Validation result with any errors
 */
export function validateAIProviderConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  
  try {
    const config = getAIProviderConfig()
    
    if (!config.apiKey) {
      errors.push(`API key not found for ${config.provider}`)
    }
    
    if (config.provider === 'openai' && !process.env.OPENAI_API_KEY) {
      errors.push('OPENAI_API_KEY environment variable is required for OpenAI provider')
    }
    
    if (config.provider === 'google') {
      if (isVertexAIModeEnabled()) {
        const vertexValidation = validateVertexEnv()
        errors.push(...vertexValidation.errors)
      } else if (!process.env.GOOGLE_AI_API_KEY) {
        errors.push('GOOGLE_AI_API_KEY environment variable is required for Google AI provider')
      }
    }
    
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'Unknown configuration error')
  }
  
  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * Get available AI providers based on configured API keys
 * @returns Array of available providers
 */
export function getAvailableProviders(): EmbeddingProvider[] {
  const providers: EmbeddingProvider[] = []
  
  if (process.env.OPENAI_API_KEY) {
    providers.push('openai')
  }
  
  if (process.env.GOOGLE_AI_API_KEY || isVertexAIModeEnabled()) {
    providers.push('google')
  }
  
  return providers
}

/**
 * Switch AI provider (for runtime configuration)
 * @param provider - The provider to switch to
 * @returns Success status
 */
export function switchAIProvider(provider: EmbeddingProvider): { success: boolean; message: string } {
  try {
    const availableProviders = getAvailableProviders()
    
    if (!availableProviders.includes(provider)) {
      return {
        success: false,
        message: `Provider ${provider} is not available. Available providers: ${availableProviders.join(', ')}`
      }
    }
    
    // Update environment variable (this would typically be done through a config service)
    process.env.EMBEDDING_PROVIDER = provider
    
    return {
      success: true,
      message: `Successfully switched to ${provider} provider`
    }
  } catch (error) {
    return {
      success: false,
      message: `Failed to switch provider: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}
