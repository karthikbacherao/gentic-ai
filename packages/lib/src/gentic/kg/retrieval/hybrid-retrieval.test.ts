import { describe, expect, it } from 'vitest';
import {
  createInMemoryKnowledgeGraphRepository,
  DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE,
  mintKnowledgeEdge,
  mintKnowledgeNode,
  runHybridKnowledgeRetrieval,
  stableKnowledgeId,
} from '../index';

describe('runHybridKnowledgeRetrieval', () => {
  it('activates linked chunk nodes from vector seeds', async () => {
    const repo = createInMemoryKnowledgeGraphRepository();
    const tenantId = 'tenant-1';
    const userId = 'u1';
    const space = 'knowledge:org';
    const docId = 'doc-1';
    const c1 = 'chunk-1';
    const c2 = 'chunk-2';

    const n1 = stableKnowledgeId(tenantId, 'source_chunk', c1);
    const n2 = stableKnowledgeId(tenantId, 'source_chunk', c2);

    await repo.upsertNode(
      mintKnowledgeNode(tenantId, {
        id: n1,
        userId,
        spaceName: space,
        nodeType: 'source_chunk',
        sourceChunkId: c1,
        sourceDocumentId: docId,
      }),
    );
    await repo.upsertNode(
      mintKnowledgeNode(tenantId, {
        id: n2,
        userId,
        spaceName: space,
        nodeType: 'source_chunk',
        sourceChunkId: c2,
        sourceDocumentId: docId,
      }),
    );
    await repo.upsertEdge(
      mintKnowledgeEdge(tenantId, {
        id: stableKnowledgeId(tenantId, 'next_chunk', `${c1}:${c2}`),
        fromNodeId: n1,
        toNodeId: n2,
        relationType: 'next_chunk',
        weight: 0.9,
      }),
    );

    const result = await runHybridKnowledgeRetrieval(repo, {
      tenantId,
      userId,
      spaceName: space,
      vectorSeeds: [
        {
          sourceChunkId: c1,
          sourceDocumentId: docId,
          score: 0.9,
          graphNodeId: n1,
        },
      ],
      profile: {
        ...DEFAULT_KNOWLEDGE_ACTIVATION_PROFILE,
        hybridTopN: 5,
        triggerDepth: 2,
      },
    });

    expect(result.activatedChunkNodeIds).toContain(c1);
    expect(result.activatedChunkNodeIds).toContain(c2);
    expect(result.explainability.traversedEdgeCount).toBeGreaterThan(0);
  });
});
