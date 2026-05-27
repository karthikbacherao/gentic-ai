import { describe, expect, it } from 'vitest'
import {
  createSourceBindingSchema,
  listSourceBindingsQuerySchema,
} from '@/lib/ingestion/source-binding-schema'
import { resolveMaxPages } from '@/lib/ingestion/crawl-config'

describe('source-binding-schema', () => {
  it('accepts website source binding with collection key', () => {
    const parsed = createSourceBindingSchema.parse({
      tenantId: 'tenant-a',
      userId: 'user-a',
      sourceType: 'WEBSITE_URL',
      recordId: 'https://example.com',
      canonicalUrl: 'https://example.com',
      collectionKey: 'marketing',
      crawlMode: 'SITEMAP',
    })

    expect(parsed.sourceType).toBe('WEBSITE_URL')
    expect(parsed.collectionKey).toBe('marketing')
  })

  it('rejects invalid source type', () => {
    expect(() =>
      createSourceBindingSchema.parse({
        tenantId: 'tenant-a',
        userId: 'user-a',
        sourceType: 'DRIVE',
        recordId: 'x',
      })
    ).toThrow()
  })

  it('requires tenantId for list query', () => {
    expect(() => listSourceBindingsQuerySchema.parse({})).toThrow()
  })
})

describe('crawl-config', () => {
  it('applies phase 1 default page caps by mode', () => {
    expect(resolveMaxPages('BASIC')).toBe(25)
    expect(resolveMaxPages('SITEMAP')).toBe(500)
    expect(resolveMaxPages('FULL_SITE')).toBeNull()
  })

  it('prefers explicit maxPages override', () => {
    expect(resolveMaxPages('BASIC', 10)).toBe(10)
  })
})
