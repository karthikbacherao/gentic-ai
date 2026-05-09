import { describe, expect, it } from 'vitest';
import { mintMemNode } from './mint-node';
import { applyReinforcementDelta } from './node-mutations';
import { memNodeSchema } from './schema';
import { retrievalRankScore, rankMemNodesByRetrieval } from './scoring/retrieval-rank';

describe('retrievalRankScore', () => {
  it('orders higher reinforcement ahead when other fields equal', () => {
    const now = Date.parse('2026-05-08T12:00:00.000Z');
    const base = mintMemNode('t', {
      userId: 'u',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      content: { text: 'x' },
    });
    const boosted = applyReinforcementDelta(base, 2, 10);
    expect(retrievalRankScore(boosted, now)).toBeGreaterThan(retrievalRankScore(base, now));
  });

  it('breaks ties with ascending node id so ordering is deterministic', () => {
    const now = Date.parse('2026-05-08T12:00:00.000Z');
    const a = mintMemNode('t', {
      userId: 'u',
      spaceName: 's',
      nodeType: 'raw_turn',
      id: '10000000-0000-4000-8000-000000000001',
    });
    const b = memNodeSchema.parse({
      ...a,
      id: '20000000-0000-4000-8000-000000000001',
    });
    expect(retrievalRankScore(a, now)).toBe(retrievalRankScore(b, now));
    expect(rankMemNodesByRetrieval([b, a], now)[0]?.id).toBe(a.id);
  });
});
