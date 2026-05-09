import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mintMemNode } from '@repo/lib/gentic/mem';
import { mergeUniqueNodesByPriority, rerankWithGeminiIfConfigured } from './retrieval-enhancements';

describe('retrieval-enhancements', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('merges node groups preserving priority and uniqueness', () => {
    const a = mintMemNode('t1', { userId: 'u1', spaceName: 's', nodeType: 'raw_turn', content: { text: 'a' } });
    const b = mintMemNode('t1', { userId: 'u1', spaceName: 's', nodeType: 'raw_turn', content: { text: 'b' } });
    const c = mintMemNode('t1', { userId: 'u1', spaceName: 's', nodeType: 'raw_turn', content: { text: 'c' } });

    const out = mergeUniqueNodesByPriority(
      [
        [a, b],
        [b, c],
      ],
      10,
    );

    expect(out.map((n) => n.id)).toEqual([a.id, b.id, c.id]);
  });

  it('reranks with configured gemini reranker response', async () => {
    const a = mintMemNode('t1', { userId: 'u1', spaceName: 's', nodeType: 'raw_turn', content: { text: 'alpha' } });
    const b = mintMemNode('t1', { userId: 'u1', spaceName: 's', nodeType: 'raw_turn', content: { text: 'beta' } });
    vi.stubEnv('AGENT_MEM_GEMINI_RERANK_URL', 'https://rerank.example/v1/rerank');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ items: [{ id: b.id, score: 9 }, { id: a.id, score: 3 }] }), { status: 200 }),
      ),
    );

    const out = await rerankWithGeminiIfConfigured('hello', [a, b]);
    expect(out.map((n) => n.id)).toEqual([b.id, a.id]);
  });
});

