import { describe, expect, it } from 'vitest'
import { classifyDocument } from '@/lib/ingestion/document-classifier'

describe(`document-classifier`, () => {
  it(`maps extensions`, () => {
    expect(classifyDocument(`notes.md`, null)).toBe(`markdown`)
    expect(classifyDocument(`data.json`, null)).toBe(`json`)
    expect(classifyDocument(`page.html`, null)).toBe(`html`)
    expect(classifyDocument(`doc.pdf`, null)).toBe(`pdf`)
    expect(classifyDocument(`sheet.csv`, null)).toBe(`tabular`)
  })

  it(`falls back to mime when extension is missing`, () => {
    expect(classifyDocument(`upload`, `application/pdf`)).toBe(`pdf`)
    expect(classifyDocument(`upload`, `text/plain`)).toBe(`text`)
  })

  it(`returns binary for unknown types`, () => {
    expect(classifyDocument(`archive.zip`, null)).toBe(`binary`)
  })
})
