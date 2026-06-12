import { describe, expect, it, beforeEach } from 'vitest'
import {
  resetKnowledgeGraphRepositoryForTests,
} from '@/lib/kg/kg-repository'
import { runGraphProjectProcessor } from '@/lib/kg/processors/graph-project'
import { DEFAULT_KNOWLEDGE_GRAPH_SCHEMA } from '@repo/lib/gentic/kg'
import {
  createInMemoryKnowledgeGraphRepository,
  stableKnowledgeId,
} from '@repo/lib/gentic/kg'

describe(`graph-project processor`, () => {
  beforeEach(() => {
    resetKnowledgeGraphRepositoryForTests()
  })

  it(`projects document and chunk nodes with derived_from edges`, async () => {
    const repo = createInMemoryKnowledgeGraphRepository()
    const document = {
      id: `doc-1`,
      tenantId: `tenant-1`,
      userId: `user-1`,
      knowledgeCollectionId: null,
      documentClass: `pdf`,
      fileName: `policy.pdf`,
      contentHash: `hash1`,
      artifactVersion: 1,
      ingestArtifactId: `art-1`,
      ingestTransformId: `tr-1`,
    }
    const chunks = [
      {
        id: `chunk-1`,
        chunkIndex: 0,
        content: `Section one text.`,
        embedding: [0.1, 0.2],
        tokenEstimate: 10,
      },
      {
        id: `chunk-2`,
        chunkIndex: 1,
        content: `Section two text.`,
        embedding: [0.2, 0.3],
        tokenEstimate: 12,
      },
    ]

    const summary = await runGraphProjectProcessor({
      repo,
      schema: DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
      document,
      chunks,
    })

    // 1 document + 2 chunks + 4 onDocumentIngest derivations from default schema
    expect(summary.nodesUpserted).toBe(7)
    expect(summary.edgesUpserted).toBe(6)

    const docNodeId = stableKnowledgeId(
      document.tenantId,
      `source_document`,
      document.id,
    )
    const docNode = await repo.getNode(document.tenantId, docNodeId)
    expect(docNode?.nodeType).toBe(`source_document`)
  })
})
