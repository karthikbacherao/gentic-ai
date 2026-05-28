import { describe, expect, it } from 'vitest';
import { createInMemoryKnowledgeGraphRepository, mintKnowledgeEdge, mintKnowledgeNode, stableKnowledgeId } from './index';
import { verifyReconstructedGraph } from './graph-reconstruct-verify';

describe('verifyReconstructedGraph', () => {
  it('passes when counts and sample edges match', async () => {
    const repo = createInMemoryKnowledgeGraphRepository();
    const tenantId = 'tenant-1';
    const docId = 'doc-1';
    const chunkId = 'chunk-1';

    const docNodeId = stableKnowledgeId(tenantId, 'source_document', docId);
    const chunkNodeId = stableKnowledgeId(tenantId, 'source_chunk', chunkId);
    const regionId = stableKnowledgeId(tenantId, 'region', docId);

    await repo.upsertNode(
      mintKnowledgeNode(tenantId, {
        id: docNodeId,
        userId: 'u1',
        spaceName: 'knowledge:org',
        nodeType: 'source_document',
        sourceDocumentId: docId,
      }),
    );
    await repo.upsertNode(
      mintKnowledgeNode(tenantId, {
        id: chunkNodeId,
        userId: 'u1',
        spaceName: 'knowledge:org',
        nodeType: 'source_chunk',
        sourceChunkId: chunkId,
        sourceDocumentId: docId,
        regionId,
      }),
    );
    await repo.upsertNode(
      mintKnowledgeNode(tenantId, {
        id: regionId,
        userId: 'u1',
        spaceName: 'knowledge:org',
        nodeType: 'knowledge_region',
        regionId,
      }),
    );
    await repo.upsertEdge(
      mintKnowledgeEdge(tenantId, {
        id: stableKnowledgeId(tenantId, 'derived_from', `${chunkId}:${docId}`),
        fromNodeId: chunkNodeId,
        toNodeId: docNodeId,
        relationType: 'derived_from',
      }),
    );

    const result = await verifyReconstructedGraph({
      tenantId,
      repo,
      expected: {
        sourceDocumentCount: 1,
        sourceChunkCount: 1,
        regionCount: 1,
        minEdgeCount: 1,
      },
      sampleDocumentId: docId,
      sampleChunkId: chunkId,
    });

    expect(result.passed).toBe(true);
    expect(result.sample.documentNodeFound).toBe(true);
    expect(result.sample.chunkNodeFound).toBe(true);
    expect(result.sample.sampleEdgeFound).toBe(true);
  });
});
