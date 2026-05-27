import { describe, expect, it } from 'vitest'
import { fixedTokenChunk } from '@/lib/ingestion/fixed-token-chunker'

describe(`fixed-token-chunker`, () => {
  it(`returns empty for blank text`, () => {
    expect(fixedTokenChunk(`   `)).toEqual([])
  })

  it(`splits text with overlap`, () => {
    const text = `a`.repeat(200)
    const chunks = fixedTokenChunk(text, {
      chunkTokens: 10,
      overlapTokens: 2,
      charsPerToken: 4,
    })

    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[0]?.chunkIndex).toBe(0)
    expect(chunks[0]?.startOffset).toBe(0)
  })

  it(`preserves parent offsets`, () => {
    const text = `hello world from ingest pipeline`
    const chunks = fixedTokenChunk(text, {
      chunkTokens: 3,
      overlapTokens: 1,
      charsPerToken: 4,
    })

    expect(chunks[0]?.content.length).toBeGreaterThan(0)
    expect(chunks[0]?.endOffset).toBeGreaterThan(chunks[0]?.startOffset ?? 0)
  })
})
