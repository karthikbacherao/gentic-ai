import { describe, expect, it } from 'vitest'
import {
  inlineTextToMarkdown,
  shouldUseInlineTextExtract,
} from '@/lib/ingestion/inline-text-extract'

describe(`inline-text-extract`, () => {
  it(`qualifies small text-like classes`, () => {
    expect(shouldUseInlineTextExtract(`text`, 100)).toBe(true)
    expect(shouldUseInlineTextExtract(`pdf`, 100)).toBe(false)
    expect(shouldUseInlineTextExtract(`text`, 600_000)).toBe(false)
  })

  it(`wraps json in a fenced block`, () => {
    const md = inlineTextToMarkdown(
      Buffer.from(`{"a":1}`),
      `json`,
      `data.json`,
    )
    expect(md).toContain('```json')
    expect(md).toContain('{"a":1}')
  })
})
