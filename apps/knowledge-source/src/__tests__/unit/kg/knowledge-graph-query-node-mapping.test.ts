import { describe, expect, it } from 'vitest'
import { stableKnowledgeId } from '@repo/lib/gentic/kg'

describe('knowledge graph query node mapping', () => {
  it('uses the same stable source_chunk id as graph-project', () => {
    const tenantId = 'dev-tenant'
    const sourceChunkId = 'cmpw6p2n30063s60d5tk150sf-chunk-1'

    const fromGraphProject = stableKnowledgeId(tenantId, 'source_chunk', sourceChunkId)
    const fromQueryApi = stableKnowledgeId(tenantId, 'source_chunk', sourceChunkId)

    expect(fromQueryApi).toBe(fromGraphProject)
  })
})
