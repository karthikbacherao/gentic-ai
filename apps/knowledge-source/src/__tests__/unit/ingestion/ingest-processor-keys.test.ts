import { describe, expect, it } from 'vitest'
import {
  normalizeProcessorKey,
  WM_DEFINITION_TO_PROCESSOR,
} from '@/lib/ingestion/ingest-processor-keys'

describe(`ingest-processor-keys`, () => {
  it(`maps WM definition keys`, () => {
    expect(
      normalizeProcessorKey(`knowledge.post.tag`),
    ).toBe(`tag`)
    expect(
      normalizeProcessorKey(`knowledge.graph.project`),
    ).toBe(`graph-project`)
  })

  it(`accepts internal processor keys`, () => {
    expect(normalizeProcessorKey(`ner-re`)).toBe(`ner-re`)
  })

  it(`covers all post-handoff WM keys`, () => {
    expect(Object.keys(WM_DEFINITION_TO_PROCESSOR)).toHaveLength(5)
  })
})
