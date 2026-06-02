import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  isLlmDeidAssistEnabled,
  mergeLlmDeidCandidates,
  proposeLlmDeidMappingCandidates,
} from '@/lib/ingestion/deid-llm-assist'

describe(`deid-llm-assist`, () => {
  afterEach(() => {
    delete process.env.KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST
  })

  it(`requires policy and env for enablement`, () => {
    process.env.KNOWLEDGE_INGEST_DEID_ENABLE_LLM_ASSIST = `true`
    expect(isLlmDeidAssistEnabled({ enableLlmAssist: true })).toBe(true)
    expect(isLlmDeidAssistEnabled({ enableLlmAssist: false })).toBe(false)
  })

  it(`merges llm candidates into transformed markdown`, () => {
    const merged = mergeLlmDeidCandidates(
      `Patient John Doe visited.`,
      [],
      [{ kind: `person_name`, originalValue: `John Doe` }],
    )

    expect(merged.transformedMarkdown).toMatch(
      /<PII_LLM_PERSON_NAME_[0-9a-f-]{36}>/,
    )
    expect(merged.llmAddedCount).toBe(1)
    expect(merged.mappings[0]?.entityUuid).toBeDefined()
  })

  it(`parses model json and dedupes existing mappings`, async () => {
    const client = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: `[{"kind":"person_name","originalValue":"Jane Roe"}]`,
        }),
      },
    }

    const result = await proposeLlmDeidMappingCandidates(
      `Contact Jane Roe.`,
      [{ token: `<PII_EMAIL_1>`, kind: `email`, originalValue: `a@b.com` }],
      client as never,
    )

    expect(result.applied).toBe(true)
    expect(result.candidates).toHaveLength(1)
    expect(result.candidates[0]?.originalValue).toBe(`Jane Roe`)
  })

  it(`returns empty candidates when model fails`, async () => {
    const client = {
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error(`quota`)),
      },
    }

    const result = await proposeLlmDeidMappingCandidates(
      `text`,
      [],
      client as never,
    )

    expect(result.candidates).toEqual([])
    expect(result.error).toContain(`quota`)
  })
})
