import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { InMemoryMemRepository } from './memory-repository';
import { mintMemNode } from './mint-node';
import { memLinkSchema } from './schema';
import { graphRetrieval } from './retrieval/graph';
import { PermissiveMemPolicyGuard } from './policy';
import { StubMemSpaceResolver } from './space-resolver';

function link(tenantId: string, fromId: string, toId: string, weight?: number) {
  return memLinkSchema.parse({
    id: randomUUID(),
    tenantId,
    fromNodeId: fromId,
    toNodeId: toId,
    relationType: 'derived_from',
    weight: weight ?? 1,
    createdAt: new Date().toISOString(),
  });
}

describe('graphRetrieval', () => {
  it('walks outbound links within depth and fanout', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();

    const a = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 'conversation:distilled',
      nodeType: 'raw_turn',
      content: { text: 'a' },
    });
    const b = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 'conversation:distilled',
      nodeType: 'distilled_fact',
      content: { text: 'b' },
    });
    const c = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 'conversation:distilled',
      nodeType: 'summary',
      content: { text: 'c' },
    });
    await repo.upsertNode(a);
    await repo.upsertNode(b);
    await repo.upsertNode(c);
    await repo.upsertLink(link('t1', a.id, b.id));
    await repo.upsertLink(link('t1', b.id, c.id, 2));

    const result = await graphRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u1',
      spaceName: 'conversation:distilled',
      seedNodeIds: [a.id],
      depth: 3,
      maxFanoutPerHop: 10,
      limit: 20,
    });

    expect(new Set(result.nodes.map((n) => n.id))).toEqual(new Set([a.id, b.id, c.id]));
    expect(result.explainability.mode).toBe('graph');
    expect(result.explainability.traversedEdgeCount).toBeGreaterThanOrEqual(2);
  });

  it('does not follow edges into another user partition', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();

    const a = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 's',
      nodeType: 'raw_turn',
    });
    const other = mintMemNode('t1', {
      userId: 'u2',
      spaceName: 's',
      nodeType: 'raw_turn',
    });
    await repo.upsertNode(a);
    await repo.upsertNode(other);
    await repo.upsertLink(link('t1', a.id, other.id));

    const result = await graphRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u1',
      spaceName: 's',
      seedNodeIds: [a.id],
      depth: 2,
      maxFanoutPerHop: 10,
      limit: 20,
    });

    expect(result.nodes.every((n) => n.userId === 'u1')).toBe(true);
    expect(result.nodes.some((n) => n.id === other.id)).toBe(false);
  });
});
