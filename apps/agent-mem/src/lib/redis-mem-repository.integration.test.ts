import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mintMemNode } from '@repo/lib/gentic/mem';

import {
  loadSweepProgress,
  redisSweepCheckpointKey,
  redisSweepProgressKey,
  saveSweepProgress,
  sweepUniverseSignature,
  sweepProgressSchema,
} from '@/lib/sweep-checkpoint-redis';

import { createRedisMemRepository } from '@/lib/redis-mem-repository';

/**
 * Hits a real Redis. Local: set **`REDIS_URL`** or **`AGENT_MEM_INTEGRATION_REDIS_URL`**.
 * CI without Redis skips this suite.
 */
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
  const p = [`agentmem:v1:n:${tenantId}:*`, `agentmem:v1:zspace:${tenantId}:*`, `agentmem:v1:u:${tenantId}:*`, `agentmem:v1:l:${tenantId}:*`, `agentmem:v1:lf:${tenantId}:*`, `agentmem:v1:lt:${tenantId}:*`, `agentmem:v1:sweep:last:*:${tenantId}:*`, `agentmem:v1:sweep:progress:*:${tenantId}:*`];
  await Promise.all(p.map((glob) => unlinkGlob(redis, glob)));
}

describe.skipIf(!integrationRedisUrl)('redis-mem-repository (integration)', () => {
  let redis: Redis | undefined;
  let redisReachable = false;
  let tenantId: string;

  beforeAll(async () => {
    const r = new Redis(integrationRedisUrl, { maxRetriesPerRequest: 3, lazyConnect: true });
    r.on('error', () => undefined);
    try {
      await r.connect();
      await r.ping();
      redis = r;
      redisReachable = true;
      tenantId = `it_${randomUUID()}`;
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

  it('stores nodes per space and deletes with link cleanup', async ({ skip }) => {
    skip(!redisReachable || !redis, 'Redis unreachable (wrong URL/AUTH/offline)');

    const repo = createRedisMemRepository(redis);
    const userId = 'int-user-link';
    const space = 'session:short-term';

    const n1 = mintMemNode(tenantId, { userId, spaceName: space, nodeType: 'fact', content: { text: 'one' } });
    const n2 = mintMemNode(tenantId, { userId, spaceName: space, nodeType: 'fact', content: { text: 'two' } });
    await repo.upsertNode(n1);
    await repo.upsertNode(n2);

    expect((await repo.listNodeIdsForUser(tenantId, userId)).sort()).toEqual([n1.id, n2.id].sort());

    const link = {
      id: randomUUID(),
      tenantId,
      fromNodeId: n1.id,
      toNodeId: n2.id,
      relationType: 'mentions',
      createdAt: new Date().toISOString(),
    };
    await repo.upsertLink(link);

    await repo.deleteNode(tenantId, n1.id);

    expect(await redis.get(`agentmem:v1:l:${tenantId}:${link.id}`)).toBeNull();
    expect(await repo.getNode(tenantId, n2.id)).not.toBeNull();

    await repo.deleteAllForUser(tenantId, userId);
    expect(await repo.listNodeIdsForUser(tenantId, userId)).toEqual([]);
    expect(await repo.getNode(tenantId, n2.id)).toBeNull();
  });

  it('persist sweep progress keyed by tenant and user', async ({ skip }) => {
    skip(!redisReachable || !redis, 'Redis unreachable (wrong URL/AUTH/offline)');
    const userId = 'int-user-sweep-progress';
    const now = new Date().toISOString();
    const rec = sweepProgressSchema.parse({
      sweepKey: 'recency_decay:v1',
      tenantId,
      userId,
      offset: 10,
      universeSignature: sweepUniverseSignature(['a']),
      cappedToMaxNodes: 5000,
      cumulativeExamined: 3,
      cumulativeUpdated: 1,
      startedAtIso: now,
      updatedAtIso: now,
    });
    await saveSweepProgress(redis, rec);

    expect(await redis.get(redisSweepProgressKey(tenantId, userId))).toContain('"offset":10');
    expect((await loadSweepProgress(redis, tenantId, userId))?.offset).toBe(10);

    await redis.unlink(redisSweepCheckpointKey(tenantId, userId), redisSweepProgressKey(tenantId, userId));
  });

  it('supports getLink and deleteLink', async ({ skip }) => {
    skip(!redisReachable || !redis, 'Redis unreachable (wrong URL/AUTH/offline)');
    const repo = createRedisMemRepository(redis);
    const uid = 'int-user-getlink';
    const space = 'session:short-term';
    const n1 = mintMemNode(tenantId, { userId: uid, spaceName: space, nodeType: 'fact' });
    const n2 = mintMemNode(tenantId, { userId: uid, spaceName: space, nodeType: 'fact' });
    await repo.upsertNode(n1);
    await repo.upsertNode(n2);

    const linkId = randomUUID();
    await repo.upsertLink({
      id: linkId,
      tenantId,
      fromNodeId: n1.id,
      toNodeId: n2.id,
      relationType: 'derived-from',
      createdAt: new Date().toISOString(),
    });

    expect((await repo.listLinksTo(tenantId, n2.id)).some((l) => l.id === linkId)).toBe(true);
    expect((await repo.getLink(tenantId, linkId))?.relationType).toBe('derived-from');
    await repo.deleteLink(tenantId, linkId);
    expect(await repo.getLink(tenantId, linkId)).toBeNull();
    expect(await repo.listLinksFrom(tenantId, n1.id)).toHaveLength(0);

    await repo.deleteAllForUser(tenantId, uid);
  });
});
