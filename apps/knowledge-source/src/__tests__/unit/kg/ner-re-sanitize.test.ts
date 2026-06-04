import { describe, expect, it } from 'vitest'
import {
  resolveAllowedEntityType,
  sanitizeExtractedEntities,
} from '@/lib/kg/processors/ner-re'

describe('ner-re entity sanitization', () => {
  const allowed = [`ORG`, `PERSON`, `PRODUCT`, `EMAIL`]
  const source = `Jane Doe at Acme Corp sells Acme Cloud Suite. Contact sales@acme.com. Try our Free Revenue Leak Audit today.`

  it('drops undefined or disallowed entity types', () => {
    const kept = sanitizeExtractedEntities(
      [
        { surface: `Jane Doe`, entityType: `PERSON` },
        { surface: `Acme Cloud Suite`, entityType: `PRODUCT` },
        { surface: `Free Revenue Leak Audit`, entityType: `CONCEPT` },
        { surface: `Talking Sales Expert`, entityType: `` },
        { surface: `sales@acme.com`, entityType: `EMAIL` },
      ],
      { allowedEntityTypes: allowed, sourceText: source, minTokenLength: 3, maxEntitiesPerChunk: 12 },
    )
    expect(kept.map((e) => e.surface)).toEqual([
      `Jane Doe`,
      `Acme Cloud Suite`,
      `sales@acme.com`,
    ])
    expect(kept.every((e) => allowed.includes(e.entityType))).toBe(true)
  })

  it('drops surfaces not verbatim in source text', () => {
    const kept = sanitizeExtractedEntities(
      [{ surface: `Ghost Product`, entityType: `PRODUCT` }],
      { allowedEntityTypes: allowed, sourceText: source, minTokenLength: 3, maxEntitiesPerChunk: 12 },
    )
    expect(kept).toHaveLength(0)
  })

  it('maps common aliases to allowed types', () => {
    expect(resolveAllowedEntityType(`organization`, allowed)).toBe(`ORG`)
    expect(resolveAllowedEntityType(`individual`, allowed)).toBe(`PERSON`)
    expect(resolveAllowedEntityType(`FEATURE`, allowed)).toBeNull()
  })
})
