import { describe, expect, it } from 'vitest'
import {
  buildContentRef,
  hashContent,
  nextArtifactVersion,
  sanitizeFileName,
} from '@/lib/ingestion/content-hash'

describe('content-hash', () => {
  it('hashes buffer deterministically', () => {
    const a = hashContent(Buffer.from('hello'))
    const b = hashContent(Buffer.from('hello'))
    expect(a).toBe(b)
    expect(a).toHaveLength(64)
  })

  it('builds tenant-scoped contentRef paths', () => {
    const ref = buildContentRef({
      tenantId: 'tenant-a',
      contentHash: 'abc123',
      version: 2,
      fileName: 'My Doc.pdf',
    })
    expect(ref).toBe('tenant-a/abc123/v2/My_Doc.pdf')
  })

  it('sanitizes unsafe file names', () => {
    expect(sanitizeFileName('../../evil.exe')).toBe('evil.exe')
  })

  it('increments version and links supersedes', () => {
    expect(nextArtifactVersion(null)).toEqual({ version: 1, supersedesId: null })
    expect(nextArtifactVersion({ id: 'prev', version: 3 })).toEqual({
      version: 4,
      supersedesId: 'prev',
    })
  })
})
