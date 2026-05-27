import { describe, expect, it, vi } from 'vitest'
import { quickExtractToMarkdown } from '@/lib/ingestion/gemini-quick-extract'

describe(`gemini-quick-extract`, () => {
  it(`uploads, generates markdown, and deletes the file`, async () => {
    const deleteMock = vi.fn().mockResolvedValue(undefined)
    const client = {
      files: {
        upload: vi.fn().mockResolvedValue({
          name: `files/test-upload`,
          uri: `https://example/files/test-upload`,
          mimeType: `application/pdf`,
        }),
        delete: deleteMock,
      },
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: `# Title\n\nBody`,
        }),
      },
    }

    const result = await quickExtractToMarkdown({
      buffer: Buffer.from(`%PDF-1.4`),
      fileName: `doc.pdf`,
      mimeType: `application/pdf`,
      client: client as never,
    })

    expect(result.markdown).toContain(`Title`)
    expect(result.geminiFileName).toBe(`files/test-upload`)
    expect(deleteMock).toHaveBeenCalledWith({ name: `files/test-upload` })
  })
})
