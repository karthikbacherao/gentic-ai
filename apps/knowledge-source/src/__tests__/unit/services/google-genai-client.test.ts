import { describe, expect, it, beforeEach } from 'vitest'
import {
  isVertexAIModeEnabled,
  validateVertexEnv,
} from '@/lib/services/google-genai-client'

describe('google-genai-client vertex env validation', () => {
  beforeEach(() => {
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI
    delete process.env.GOOGLE_CLOUD_PROJECT
    delete process.env.GOOGLE_CLOUD_LOCATION
  })

  it('detects vertex mode flag', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    expect(isVertexAIModeEnabled()).toBe(true)
  })

  it('returns validation errors when required env vars are missing', () => {
    const result = validateVertexEnv()
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('passes validation when all required vertex env vars are set', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    process.env.GOOGLE_CLOUD_PROJECT = 'test-project'
    process.env.GOOGLE_CLOUD_LOCATION = 'us-central1'

    const result = validateVertexEnv()
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })
})

