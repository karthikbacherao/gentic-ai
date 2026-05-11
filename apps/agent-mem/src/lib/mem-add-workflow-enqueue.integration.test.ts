import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/workflow-stub', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/workflow-stub')>();
  return {
    ...actual,
    enqueueMemAddedAfterWrite: vi.fn(() => Promise.resolve()),
  };
});

import * as workflowStub from '@/lib/workflow-stub';
import { POST } from '@/app/api/mem/add/route';

/** Local: set **`REDIS_URL`** or **`AGENT_MEM_INTEGRATION_REDIS_URL`**. */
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
  await Promise.all(
    [
      `agentmem:v1:n:${tenantId}:*`,
      `agentmem:v1:zspace:${tenantId}:*`,
      `agentmem:v1:u:${tenantId}:*`,
      `agentmem:v1:l:${tenantId}:*`,
      `agentmem:v1:lf:${tenantId}:*`,
      `agentmem:v1:lt:${tenantId}:*`,
    ].map((glob) => unlinkGlob(redis, glob)),
  );
}

describe.skipIf(!integrationRedisUrl)('mem add — workflow enqueue (integration)', () => {
  let redis: Redis | undefined;
  let redisReachable = false;
  let tenantId: string;
  let apiToken: string;

  beforeAll(async () => {
    process.env.REDIS_URL = integrationRedisUrl!;
    apiToken = `enqueue_${randomUUID()}`;
    process.env.AGENT_MEM_API_TOKEN = apiToken;
    tenantId = `t_${randomUUID()}`;
    vi.mocked(workflowStub.enqueueMemAddedAfterWrite).mockClear();

    const r = new Redis(integrationRedisUrl!, { maxRetriesPerRequest: 3, lazyConnect: true });
    r.on('error', () => undefined);
    try {
      await r.connect();
      await r.ping();
      redis = r;
      redisReachable = true;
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

  it('calls enqueueMemAddedAfterWrite with mem.node.added after successful add', async ({ skip }) => {
    skip(!redisReachable || !redis, 'Redis unreachable (wrong URL/AUTH/offline)');
    const userId = `u_${randomUUID().slice(0, 12)}`;

    const res = await POST(
      new Request('http://test/api/mem/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
          'X-Tenant-Id': tenantId,
        },
        body: JSON.stringify({
          userId,
          spaceName: 'conversation:summary',
          nodeType: 'conversation_summary',
          content: {
            text: 'User prefers short answers.',
          },
        }),
      }),
    );

    expect(res.status).toBe(200);
    expect(workflowStub.enqueueMemAddedAfterWrite).toHaveBeenCalledTimes(1);

    const event = vi.mocked(workflowStub.enqueueMemAddedAfterWrite).mock.calls[0][0];
    expect(event.eventType).toBe('mem.node.added');
    expect(event.tenantId).toBe(tenantId);
    expect(event.userId).toBe(userId);
    expect(event.spaceName).toBe('conversation:summary');
    expect(event.nodeType).toBe('conversation_summary');

    const body = await res.json();
    expect(body.node?.id).toBe(event.nodeId);

    /** UUID v4 shape from **`node.id`** persistence */
    expect(event.nodeId).toMatch(/^[0-9a-f-]{36}$/i);
  });
});
