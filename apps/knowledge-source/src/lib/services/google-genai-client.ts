import { GoogleGenAI } from '@google/genai'

const VERTEX_TRUE = 'true'

export interface VertexEnvValidationResult {
  valid: boolean
  errors: string[]
}

export function isVertexAIModeEnabled(): boolean {
  return process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === VERTEX_TRUE
}

export function validateVertexEnv(): VertexEnvValidationResult {
  const errors: string[] = []

  if (!isVertexAIModeEnabled()) {
    errors.push('GOOGLE_GENAI_USE_VERTEXAI=true is required for Vertex AI mode')
  }

  if (!process.env.GOOGLE_CLOUD_PROJECT) {
    errors.push('GOOGLE_CLOUD_PROJECT is required for Vertex AI mode')
  }

  if (!process.env.GOOGLE_CLOUD_LOCATION) {
    errors.push('GOOGLE_CLOUD_LOCATION is required for Vertex AI mode')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function createGoogleGenAIClient(): GoogleGenAI {
  if (isVertexAIModeEnabled()) {
    const validation = validateVertexEnv()
    if (!validation.valid) {
      throw new Error(
        `Invalid Vertex AI Gemini configuration: ${validation.errors.join('; ')}`
      )
    }

    // In Vertex mode, SDK picks up ADC + project/location from env.
    return new GoogleGenAI()
  }

  if (!process.env.GOOGLE_AI_API_KEY) {
    throw new Error(
      'GOOGLE_AI_API_KEY is required when GOOGLE_GENAI_USE_VERTEXAI is not enabled'
    )
  }

  return new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY })
}

