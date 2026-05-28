/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/tests/gemini-embedding-2
 */

import { describe, expect, it } from 'vitest'
import {
  formatGeminiEmbedding2Content,
  isGeminiEmbedding2Model,
  resolveGeminiEmbeddingOutputDimensionality,
} from '@/lib/services/gemini-embedding-2'

describe(`gemini-embedding-2`, () => {
  it(`detects embedding-2 model ids`, () => {
    expect(isGeminiEmbedding2Model(`gemini-embedding-2`)).toBe(true)
    expect(isGeminiEmbedding2Model(`gemini-embedding-001`)).toBe(false)
  })

  it(`formats asymmetric query and document prompts`, () => {
    expect(
      formatGeminiEmbedding2Content({
        role: `query`,
        content: `What is Askable?`,
        queryTask: `search result`,
      }),
    ).toBe(`task: search result | query: What is Askable?`)

    expect(
      formatGeminiEmbedding2Content({
        role: `document`,
        content: `Body text`,
        title: `Fixture.pdf`,
      }),
    ).toBe(`title: Fixture.pdf | text: Body text`)

    expect(
      formatGeminiEmbedding2Content({
        role: `document`,
        content: `Body text`,
      }),
    ).toBe(`title: none | text: Body text`)
  })

  it(`parses output dimensionality from env`, () => {
    process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY = `1536`
    expect(resolveGeminiEmbeddingOutputDimensionality()).toBe(1536)
    process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY = `oops`
    expect(resolveGeminiEmbeddingOutputDimensionality()).toBeUndefined()
    delete process.env.GOOGLE_EMBEDDING_OUTPUT_DIMENSIONALITY
  })
})
