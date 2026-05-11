import { describe, expect, it } from 'vitest';

import { InMemoryMemRepository } from './memory-repository';
import { MemService } from './mem-service';
import { PermissiveMemPolicyGuard } from './policy';
import { StubMemSpaceResolver } from './space-resolver';

describe('MemService workflow triggers (conversation:summary)', () => {
  it('materializes derivation summary rows + heuristic shards via schema', async () => {

    const repo = new InMemoryMemRepository();

    const svc = new MemService({
      repo,
      policy: new PermissiveMemPolicyGuard(),
      spaces: new StubMemSpaceResolver(),
    });

    const tenantId = 'tenant_ws';
    const userId = 'user_ws';
    const ctx = {
      tenantId,
      actorType: 'external_api' as const,
      scopes: ['mem:*'],
    };

    const { node } = await svc.addNode(ctx, {
      userId,
      spaceName: 'conversation:summary',
      nodeType: 'conversation_summary',
      content: {
        text:
          'Conversation summary: User wants billing by email. ' +
          'User prefers concise answers.',
      },
      tags: [],
    });

    const res = await svc.processWorkflowEvent(
      {
        tenantId,
        actorType: 'agent_runtime',
        scopes: [],
      },
      {
        eventType: 'mem.node.added',
        tenantId,
        nodeId: node.id,
        userId,
        spaceName: 'conversation:summary',
        nodeType: 'conversation_summary',
        schemaVersion: node.schemaVersion,
      },
    );

    expect(res.handled).toBe(true);
    expect(res.created?.includes('summary')).toBe(true);

    const distilled = await svc.query(ctx, {
      mode: 'keyed',
      userId,
      spaceName: 'conversation:distilled',
      limit: 50,
    });

    expect(distilled.nodes.some((n) => n.nodeType === 'summary')).toBe(true);

  });

});
