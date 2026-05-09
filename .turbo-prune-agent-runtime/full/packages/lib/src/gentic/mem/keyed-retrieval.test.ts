import { describe, expect, it } from 'vitest';
import { InMemoryMemRepository } from './memory-repository';
import { mintMemNode } from './mint-node';
import { keyedRetrieval } from './retrieval/keyed';
import { PermissiveMemPolicyGuard } from './policy';
import { StubMemSpaceResolver } from './space-resolver';
import { applySuppressForRetrieval } from './node-mutations';

describe('keyedRetrieval', () => {
  it('isolates tenants', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();
    const tenantA = mintMemNode('tenant-a', {
      userId: 'user-1',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      content: { text: 'hello a' },
    });
    const tenantB = mintMemNode('tenant-b', {
      userId: 'user-1',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      content: { text: 'hello b' },
    });
    await repo.upsertNode(tenantA);
    await repo.upsertNode(tenantB);

    const ra = await keyedRetrieval(repo, policy, spaces, {
      tenantId: 'tenant-a',
      userId: 'user-1',
      spaceName: 'session:short-term',
    });
    const rb = await keyedRetrieval(repo, policy, spaces, {
      tenantId: 'tenant-b',
      userId: 'user-1',
      spaceName: 'session:short-term',
    });

    expect(ra.nodes).toHaveLength(1);
    expect(ra.nodes[0]?.tenantId).toBe('tenant-a');
    expect(rb.nodes).toHaveLength(1);
    expect(rb.nodes[0]?.tenantId).toBe('tenant-b');
  });

  it('filters tags', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u1',
        spaceName: 'session:short-term',
        nodeType: 'raw_turn',
        tags: ['topic:billing'],
      })
    );
    await repo.upsertNode(
      mintMemNode('t1', {
        userId: 'u1',
        spaceName: 'session:short-term',
        nodeType: 'raw_turn',
        tags: ['topic:support'],
      })
    );

    const r = await keyedRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u1',
      spaceName: 'session:short-term',
      tagsFilter: ['topic:billing'],
    });
    expect(r.nodes).toHaveLength(1);
    expect(r.nodes[0]?.tags).toContain('topic:billing');
  });

  it('excludes suppressed nodes from keyed results but counts skips', async () => {
    const repo = new InMemoryMemRepository();
    const policy = new PermissiveMemPolicyGuard();
    const spaces = new StubMemSpaceResolver();

    const a = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      content: { text: 'seen' },
    });
    const b = mintMemNode('t1', {
      userId: 'u1',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      content: { text: 'hidden' },
    });
    await repo.upsertNode(a);
    await repo.upsertNode(applySuppressForRetrieval(b, { tag: 'workflow:suppressed_test' }));

    const r = await keyedRetrieval(repo, policy, spaces, {
      tenantId: 't1',
      userId: 'u1',
      spaceName: 'session:short-term',
      limit: 10,
    });
    expect(r.nodes).toHaveLength(1);
    expect(r.nodes[0]?.content.text).toBe('seen');
    expect(r.explainability.suppressedSkips).toBeGreaterThanOrEqual(1);
  });
});
