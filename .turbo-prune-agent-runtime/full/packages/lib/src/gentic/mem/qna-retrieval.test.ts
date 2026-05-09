import { describe, expect, it } from 'vitest';
import { InMemoryMemRepository } from './memory-repository';
import { mintMemNode } from './mint-node';
import { MEM_NODE_EMBEDDING_ATTRIBUTE, qnaRetrieval, qnaRetrievalLexical } from './retrieval/qna';
import { PermissiveMemPolicyGuard } from './policy';
import { StubMemSpaceResolver } from './space-resolver';

describe('qnaRetrieval', () => {
  it('prioritizes nodes whose text overlaps the NL query tokens', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();

    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 'conversation:distilled',
        nodeType: 'raw_turn',
        content: { text: 'We discussed onboarding timeline and billing cycles.' },
      })
    );
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 'conversation:distilled',
        nodeType: 'raw_turn',
        content: { text: 'Unrelated gardening tips for spring planting calendar.' },
      })
    );

    const res = await qnaRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u',
      spaceName: 'conversation:distilled',
      query: 'What did we say about onboarding and billing?',
      limit: 5,
    });

    expect(res.nodes).toHaveLength(1);
    expect(res.nodes[0]?.content.text).toContain('onboarding');
    expect(res.explainability.mode).toBe('qna');
    expect(res.explainability.termCount).toBeGreaterThanOrEqual(1);
  });

  it('returns empty hits for blank semantic query', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 's',
        nodeType: 'raw_turn',
        content: { text: 'hello' },
      })
    );

    const res = await qnaRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u',
      spaceName: 's',
      query: '   ',
      limit: 5,
    });
    expect(res.nodes).toHaveLength(0);
  });

  it('ranks by queryEmbedding cosine when semanticWeight is high (lexical disfavored)', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();

    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 's',
        nodeType: 'raw_turn',
        content: { text: 'pick me by vector', attributes: { [MEM_NODE_EMBEDDING_ATTRIBUTE]: [1, 0] } },
      }),
    );
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 's',
        nodeType: 'raw_turn',
        content: {
          text: 'lexical jackpot unrelated gardening soil compost',
          attributes: { [MEM_NODE_EMBEDDING_ATTRIBUTE]: [0, 1] },
        },
      }),
    );

    const res = await qnaRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u',
      spaceName: 's',
      query: 'gardening soil compost lexical',
      queryEmbedding: [1, 0],
      semanticWeight: 1,
      limit: 5,
    });

    expect(res.nodes[0]?.content.text).toContain('pick me by vector');
    expect(res.explainability.rankingSignal).toBe('hybrid_semantic_lexical');
  });

  it('supports embedding-only qna when queryEmbedding is set', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u',
        spaceName: 's',
        nodeType: 'raw_turn',
        content: { text: '', attributes: { memEmbedding: [0.2, 0.9] } },
      }),
    );

    const res = await qnaRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u',
      spaceName: 's',
      query: '   ',
      queryEmbedding: [0, 1],
      semanticWeight: 1,
      limit: 5,
    });
    expect(res.nodes).toHaveLength(1);
    expect(res.explainability.semanticBlendWeight).toBe(1);
    expect(qnaRetrievalLexical).toBe(qnaRetrieval);
  });
});
