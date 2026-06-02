import { describe, expect, it } from 'vitest'
import {
  deidentifyMarkdown,
  getDefaultDeidPatternConfigs,
  reidentifyText,
} from '@/lib/ingestion/deid-transform'

describe(`deid-transform`, () => {
  it(`replaces email and phone with uuid tokens`, () => {
    const input = `Reach me at a@example.com or +1 (212) 555-0100.`
    const result = deidentifyMarkdown(input)

    expect(result.transformedMarkdown).toMatch(/<PII_EMAIL_[0-9a-f-]{36}>/)
    expect(result.transformedMarkdown).toMatch(/<PII_PHONE_[0-9a-f-]{36}>/)
    expect(result.mappings.length).toBe(2)
    expect(result.mappings[0]?.entityUuid).toBeDefined()
  })

  it(`reidentifies text from mappings`, () => {
    const source = `A a@example.com B`
    const redacted = deidentifyMarkdown(source)
    const restored = reidentifyText(redacted.transformedMarkdown, redacted.mappings)

    expect(restored).toBe(source)
  })

  it(`supports custom tenant pattern configs`, () => {
    const result = deidentifyMarkdown(
      `token is APIKEY_abcdef and email a@example.com`,
      [
        ...getDefaultDeidPatternConfigs(),
        {
          kind: `api_key`,
          pattern: `APIKEY_[A-Za-z0-9]+`,
          flags: `g`,
        },
      ],
    )

    expect(result.transformedMarkdown).toMatch(/<PII_API_KEY_[0-9a-f-]{36}>/)
  })
})
