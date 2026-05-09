import { describe, expect, it } from 'vitest';
import { mintMemNode } from './mint-node';
import { applyRecencyHalfLifeDecay, DEFAULT_RECENCY_DECAY_CONFIG } from './decay/recency-decay';

describe('applyRecencyHalfLifeDecay', () => {
  it('does not mutate updatedAt and lowers recency as age exceeds half-life', () => {
    const jan1 = mintMemNode('t', {
      userId: 'u',
      spaceName: 's',
      nodeType: 'raw_turn',
    });
    const updatedAtBefore = jan1.updatedAt;

    /** Two calendar weeks later than node's ISO timestamps (~336h). */
    const twoWeeksAfter = Date.parse(jan1.updatedAt) + 14 * 24 * 3600 * 1000;

    const decayed = applyRecencyHalfLifeDecay(jan1, twoWeeksAfter, {
      ...DEFAULT_RECENCY_DECAY_CONFIG,
      halfLifeHours: 24 * 7,
    });

    expect(decayed.updatedAt).toBe(updatedAtBefore);
    expect(decayed.scores.recency).toBeLessThan(jan1.scores.recency);
    expect(decayed.scores.recency).toBeGreaterThanOrEqual(DEFAULT_RECENCY_DECAY_CONFIG.minRecencyScore - 1e-9);
  });
});
