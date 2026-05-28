import { describe, expect, it } from 'vitest'
import {
  evaluateCollectionQualityGates,
  evaluateDocumentQualityGates,
} from '@/lib/kaas/kaas-quality-gates'

const completeRuns = [
  { processorKey: `graph-project`, status: `completed` },
  { processorKey: `tag`, status: `completed` },
  { processorKey: `ner-re`, status: `completed` },
  { processorKey: `regions`, status: `completed` },
  { processorKey: `link-inference`, status: `completed` },
]

describe(`kaas-quality-gates`, () => {
  it(`passes when all processors complete and chunks exist`, () => {
    const result = evaluateDocumentQualityGates({
      id: `doc-1`,
      sourceChunks: [{ id: `c1` }],
      ingestProcessorRuns: completeRuns,
    })
    expect(result.passed).toBe(true)
  })

  it(`fails when processors are missing`, () => {
    const result = evaluateDocumentQualityGates({
      id: `doc-1`,
      sourceChunks: [{ id: `c1` }],
      ingestProcessorRuns: [{ processorKey: `graph-project`, status: `completed` }],
    })
    expect(result.passed).toBe(false)
    expect(
      result.checks.find((c) => c.gateId === `processors_complete`)?.passed,
    ).toBe(false)
  })

  it(`blocks empty collections`, () => {
    const result = evaluateCollectionQualityGates({ sourceDocuments: [] })
    expect(result.passed).toBe(false)
    expect(
      result.checks.find((c) => c.gateId === `collection_non_empty`)?.passed,
    ).toBe(false)
  })

  it(`passes collection when all documents pass`, () => {
    const result = evaluateCollectionQualityGates({
      sourceDocuments: [
        {
          id: `doc-1`,
          sourceChunks: [{ id: `c1` }],
          ingestProcessorRuns: completeRuns,
        },
      ],
    })
    expect(result.passed).toBe(true)
    expect(result.metrics.documentsPassing).toBe(1)
  })
})
