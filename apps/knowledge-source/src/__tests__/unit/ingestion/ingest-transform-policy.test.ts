import { describe, expect, it } from 'vitest'
import { parseStoredPolicyValue } from '@/lib/ingestion/ingest-transform-policy'

describe(`ingest-transform-policy`, () => {
  it(`parses valid policy json`, () => {
    const parsed = parseStoredPolicyValue(
      JSON.stringify({
        allowReidentify: true,
        enableLlmAssist: false,
        deidPatterns: [
          {
            kind: `email`,
            pattern: `\\S+@\\S+`,
            flags: `g`,
          },
        ],
      }),
    )

    expect(parsed?.allowReidentify).toBe(true)
    expect(parsed?.deidPatterns?.length).toBe(1)
  })

  it(`returns null for invalid json`, () => {
    expect(parseStoredPolicyValue(`{bad json`)).toBeNull()
  })
})
