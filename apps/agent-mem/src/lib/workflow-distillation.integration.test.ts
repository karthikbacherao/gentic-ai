import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import {
  MemService,
  PermissiveMemPolicyGuard,
  StubMemSpaceResolver,
} from '@repo/lib/gentic/mem';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createRedisMemRepository } from '@/lib/redis-mem-repository';

function tagListFromNode(n: { tags?: string[] }): string[] {
  return Array.isArray(n.tags) ? n.tags : [];
}

/** Local: set **`REDIS_URL`** or **`AGENT_MEM_INTEGRATION_REDIS_URL`**. CI without Redis skips. */
const integrationRedisUrl =
  process.env.AGENT_MEM_INTEGRATION_REDIS_URL?.trim() || process.env.REDIS_URL?.trim() || '';

async function unlinkGlob(redis: Redis, pattern: string): Promise<void> {
  let cursor = '0';
  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
    cursor = next;
    if (keys.length > 0) await redis.unlink(...keys);
  } while (cursor !== '0');
}

async function purgeAgentMemTenant(redis: Redis, tenantId: string): Promise<void> {
  const p = [
    `agentmem:v1:n:${tenantId}:*`,
    `agentmem:v1:zspace:${tenantId}:*`,
    `agentmem:v1:u:${tenantId}:*`,
    `agentmem:v1:l:${tenantId}:*`,
    `agentmem:v1:lf:${tenantId}:*`,
    `agentmem:v1:lt:${tenantId}:*`,
  ];
  await Promise.all(p.map((glob) => unlinkGlob(redis, glob)));
}

describe.skipIf(!integrationRedisUrl)('workflow distillation (integration)', () => {
  let redis: Redis | undefined;
  let redisReachable = false;
  let tenantId = '';

  beforeAll(async () => {
    const r = new Redis(integrationRedisUrl!, { maxRetriesPerRequest: 3, lazyConnect: true });
    r.on('error', () => undefined);
    try {
      await r.connect();
      await r.ping();
      redis = r;
      redisReachable = true;
      tenantId = `it_wf_${randomUUID()}`;
    } catch {
      await r.quit().catch(() => undefined);
      redis = undefined;
      redisReachable = false;
    }
  });

  afterAll(async () => {
    if (redisReachable && redis && tenantId) await purgeAgentMemTenant(redis, tenantId);
    if (redis) await redis.quit().catch(() => undefined);
  });

  /**
   * Simulates **`apps/agent-runtime`** worker: persist summary, then **`MemService.processWorkflowEvent`**
   * with **`mem.node.added`** (same envelope **`agent-mem`** emits after **`POST /api/mem/add`**).
   */
  it('conversation:summary ingest + workflow yields distilled facts and preferences', async ({ skip }) => {
    skip(!redisReachable || !redis, 'Redis unreachable (wrong URL/AUTH/offline)');

    const repo = createRedisMemRepository(redis!);
    const service = new MemService({
      repo,
      policy: new PermissiveMemPolicyGuard(),
      spaces: new StubMemSpaceResolver(),
    });

    const userId = `u_${randomUUID().slice(0, 12)}`;
    const ctxExternal = {
      tenantId,
      actorType: 'external_api' as const,
      scopes: ['mem:*'],
    };

    const summaryText =
      'Conversation summary: User prefers concise answers and dark mode UI. ' +
      'User likes swimming on weekends. ' +
      'The dashboard has slow load times. ' +
      'User wants billing reminders by email. ' +
      'User is concerned about response latency and wants faster dashboard load times.';

    const { node: summaryNode } = await service.addNode(ctxExternal, {
      userId,
      spaceName: 'conversation:summary',
      nodeType: 'conversation_summary',
      content: { text: summaryText },
      tags: ['conversation', 'summary', 'phase1'],
    });

    const workflowCtx = {
      tenantId,
      actorType: 'agent_runtime' as const,
      scopes: ['workflow:consume'],
      traceId: `it-${randomUUID().slice(0, 8)}`,
    };

    const result = await service.processWorkflowEvent(workflowCtx, {
      eventType: 'mem.node.added',
      tenantId,
      nodeId: summaryNode.id,
      userId: summaryNode.userId,
      spaceName: summaryNode.spaceName,
      nodeType: summaryNode.nodeType,
      schemaVersion: summaryNode.schemaVersion,
    });

    expect(result.handled).toBe(true);
    expect(result.created?.length).toBeGreaterThan(0);

    const distilledKeyed = await service.query(workflowCtx, {
      mode: 'keyed',
      userId,
      spaceName: 'conversation:distilled',
      limit: 50,
    });
    expect(
      distilledKeyed &&
        typeof distilledKeyed === 'object' &&
        'nodes' in distilledKeyed &&
        Array.isArray((distilledKeyed as { nodes: unknown }).nodes),
    ).toBe(true);
    const distilledNodes = (
      distilledKeyed as {
        nodes: { nodeType: string; content?: { text?: string }; tags?: string[] }[];
      }
    ).nodes;
    expect(distilledNodes.length).toBeGreaterThan(0);
    expect(
      distilledNodes.every((n) =>
        ['distilled_fact', 'insight', 'summary'].includes(n.nodeType),
      ),
    ).toBe(true);
    const rollup = distilledNodes.find((n) => tagListFromNode(n).includes('async:rollup'));
    expect(rollup).toBeTruthy();

    expect(distilledNodes.some((n) => n.nodeType === 'summary')).toBe(true);
    const factExtracts = distilledNodes.filter((n) => n.tags?.includes('extraction:fact'));
    expect(factExtracts.length).toBeGreaterThan(0);
    expect(
      factExtracts.some((n) =>
        /\b(latency|load times|billing|dashboard)\b/i.test(n.content?.text ?? ''),
      ),
    ).toBe(true);

    const prefsKeyed = await service.query(workflowCtx, {
      mode: 'keyed',
      userId,
      spaceName: 'profile:preferences',
      limit: 50,
    });
    const prefNodes = (prefsKeyed as { nodes: { nodeType: string; tags?: string[]; content?: { text?: string } }[] })
      .nodes;
    expect(prefNodes.length).toBeGreaterThan(0);
    expect(prefNodes.every((n) => n.nodeType === 'preference')).toBe(true);
    expect(prefNodes.some((n) => n.tags?.includes('extraction:preference'))).toBe(true);
    expect(prefNodes.some((n) => /prefers|likes|wants/i.test(n.content?.text ?? ''))).toBe(true);

    const collectiveKeyed = await service.query(workflowCtx, {
      mode: 'keyed',
      userId: 'collective',
      spaceName: 'workspace:general',
      limit: 50,
    });
    const collectiveNodes = (collectiveKeyed as { nodes: { nodeType: string; content?: { text?: string } }[] }).nodes;
    expect(collectiveNodes.some((n) => n.nodeType === 'collective_fact')).toBe(true);
    expect(collectiveNodes.some((n) => n.content?.text?.startsWith('COLLECTIVE:'))).toBe(true);

    await service.deleteAllForUser(ctxExternal, userId);
  });
});
