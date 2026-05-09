import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { memNodeSchema } from './schema';
import { InMemoryMemRepository } from './memory-repository';
import { inferRecencyDecayUpdates, DEFAULT_RECENCY_DECAY_CONFIG } from './decay/recency-decay';
import { mintMemNode } from './mint-node';

describe('inferRecencyDecayUpdates', () => {
  it('drops nodes when anchor age vs asOf yields no material recency delta', () => {
    const young = mintMemNode('t', {
      userId: 'u',
      spaceName: 's',
      nodeType: 'raw_turn',
    });
    const asOf = Date.parse(young.updatedAt);
    expect(inferRecencyDecayUpdates([young], asOf, DEFAULT_RECENCY_DECAY_CONFIG)).toHaveLength(0);
  });

  it('emits rows when staleness materially lowers recency', () => {
    const fresh = mintMemNode('t', {
      userId: 'u',
      spaceName: 's',
      nodeType: 'raw_turn',
    });
    const stale = memNodeSchema.parse({
      ...fresh,
      id: randomUUID(),
      updatedAt: '2018-06-01T10:00:00.000Z',
      createdAt: '2018-06-01T10:00:00.000Z',
      eventTime: '2018-06-01T10:00:00.000Z',
    });
    const updates = inferRecencyDecayUpdates([stale], Date.UTC(2026, 4, 1), DEFAULT_RECENCY_DECAY_CONFIG);
    expect(updates).toHaveLength(1);
    expect(updates[0]?.scores.recency).toBeLessThan(stale.scores.recency);
  });
});

describe('InMemoryMemRepository.listNodeIdsForUser', () => {
  it('returns ids across spaces for the tenant user', async () => {
    const repo = new InMemoryMemRepository();
    const a = mintMemNode('t', { userId: 'u', spaceName: 's1', nodeType: 'raw_turn' });
    const b = mintMemNode('t', { userId: 'u', spaceName: 's2', nodeType: 'raw_turn' });
    await repo.upsertNode(a);
    await repo.upsertNode(b);
    expect(new Set(await repo.listNodeIdsForUser('t', 'u'))).toEqual(new Set([a.id, b.id]));
  });
});
