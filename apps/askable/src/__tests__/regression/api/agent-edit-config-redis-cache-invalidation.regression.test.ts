import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import net from 'node:net';
import { PrismaClient } from '@repo/database/client';
import {
  cacheKeyPatternForModel,
  createRedisClient,
  extendPrismaWithRedisCache,
  invalidateCachePatterns,
  uncacheOptionsForModel,
} from '@repo/prisma-extension-redis';

const REDIS_PING_TIMEOUT_MS = 5_000;
const REDIS_SCAN_TIMEOUT_MS = 10_000;
const HOOK_TIMEOUT_MS = 120_000;

function attachRedisErrorLogger(redis: ReturnType<typeof createRedisClient>): void {
  redis.on('error', (err: Error) => {
    console.warn('[AS-PERF-2-1] Redis client error (test harness):', err.message);
  });
}

async function isRedisTcpReachable(redisUrl: string, timeoutMs = REDIS_PING_TIMEOUT_MS): Promise<boolean> {
  let host: string;
  let port: number;
  try {
    const parsed = new URL(redisUrl);
    host = parsed.hostname;
    port = parsed.port ? Number(parsed.port) : 6379;
  } catch {
    return false;
  }

  return await new Promise<boolean>((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (ok: boolean) => {
      clearTimeout(timer);
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

async function pingRedisWithTimeout(redisUrl: string): Promise<boolean> {
  if (!(await isRedisTcpReachable(redisUrl))) {
    return false;
  }

  const client = createRedisClient(redisUrl);
  attachRedisErrorLogger(client);

  try {
    await Promise.race([
      client.ping(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Redis ping timeout')), REDIS_PING_TIMEOUT_MS),
      ),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    await closeRedisQuietly(client);
  }
}

async function closeRedisQuietly(
  redis: ReturnType<typeof createRedisClient> | undefined,
): Promise<void> {
  if (!redis) return;
  try {
    if (redis.status === 'ready' || redis.status === 'connect' || redis.status === 'connecting') {
      await redis.quit();
      return;
    }
  } catch {
    // fall through to disconnect
  }
  try {
    redis.disconnect(false);
  } catch {
    // ignore teardown errors (e.g. Connection is closed)
  }
}

async function redisHasAnyKey(redis: ReturnType<typeof createRedisClient>, match: string): Promise<boolean> {
  return await new Promise<boolean>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`Redis SCAN timeout for pattern ${match}`));
    }, REDIS_SCAN_TIMEOUT_MS);

    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    };

    try {
      const stream = redis.scanStream({ match });
      stream.on('data', (keys: string[]) => {
        if (keys?.length) {
          finish(true);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          if ((stream as any).destroy) (stream as any).destroy();
        }
      });
      stream.on('end', () => finish(false));
      stream.on('error', fail);
    } catch (e) {
      fail(e);
    }
  });
}

/**
 * AS-PERF-2-1: Auto-cache + `uncacheOptionsForModel` on update; `REDIS_SKIP_INVALIDATION` skips cascade SCAN for `AskbAgent`.
 */
describe.skipIf(process.env.REGRESSION_REDIS_CACHE !== '1')(
  'AS-PERF-2-1 regression: agent config cache reflects updates',
  () => {
  const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  const redisUrl = process.env.REDIS_URL || process.env.PRISMA_REDIS_URL || '';
  const hasExplicitRedisUrl = Boolean(redisUrl.trim());

  const tenantId = `test-redis-cache-tenant-${Date.now()}`;
  const userId = `test-redis-cache-user-${Date.now()}`;
  const agentId = `test-redis-cache-agent-${Date.now()}`;

  /** Raw client only passed into `extendPrismaWithRedisCache`; all assertions go through `prisma` (cached path). */
  let base: PrismaClient | undefined;
  let prisma: (ReturnType<typeof extendPrismaWithRedisCache> & PrismaClient) | undefined;
  let redis: ReturnType<typeof createRedisClient> | undefined;
  let redisRegressionReady = false;

  beforeAll(async () => {
    if (!dbUrl) throw new Error('Missing DATABASE_URL/TEST_DATABASE_URL for regression test');
    if (!hasExplicitRedisUrl) {
      console.warn(
        '[AS-PERF-2-1] Skipping: set REDIS_URL or PRISMA_REDIS_URL for Prisma cache regression.',
      );
      return;
    }

    const reachable = await pingRedisWithTimeout(redisUrl);
    if (!reachable) {
      console.warn(
        '[AS-PERF-2-1] Skipping: Redis not reachable at configured REDIS_URL/PRISMA_REDIS_URL.',
      );
      return;
    }

    redis = createRedisClient(redisUrl);
    attachRedisErrorLogger(redis);

    redisRegressionReady = true;

    // Ensure Prisma cache is enabled (tests depend on this path).
    delete process.env.PRISMA_REDIS_CACHE;

    base = new PrismaClient({
      datasources: {
        db: { url: dbUrl },
      },
    });

    prisma = extendPrismaWithRedisCache(base, redisUrl) as ReturnType<
      typeof extendPrismaWithRedisCache
    > &
      PrismaClient;
    await prisma.$connect();

    // Remove any previous cache entries for AskbAgent.
    await invalidateCachePatterns(redis, [cacheKeyPatternForModel('AskbAgent')]);

    await prisma.askbAgent.create({
      data: {
        id: agentId,
        tenantId,
        userId,
        name: 'Redis cache regression agent',
        type: 'support',
        status: 'active',
        knowledgeSourceIds: [],
        configuration: {
          languageCode: 'en',
          systemPromptOverride: 'PROMPT_OLD',
          allowedDomains: ['localhost:3000'],
          arbitraryField: 'before-update',
        },
      },
    });
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    try {
      if (redisRegressionReady && prisma) {
        await prisma.askbAgent.deleteMany({ where: { id: agentId } });
        await prisma.$disconnect();
      }
      if (base) {
        await base.$disconnect();
      }
    } finally {
      await closeRedisQuietly(redis);
      redis = undefined;
    }
  }, HOOK_TIMEOUT_MS);

  it('returns updated configuration after write (no stale reads)', async ({ skip }) => {
    if (!redisRegressionReady || !prisma || !redis) {
      skip();
      return;
    }

    const read = async () => {
      return await prisma!.askbAgent.findUnique({
        where: { id: agentId },
      });
    };

    const first = await read();
    expect(first?.configuration).toMatchObject({
      languageCode: 'en',
      systemPromptOverride: 'PROMPT_OLD',
      arbitraryField: 'before-update',
    });

    // Second read should be served from cache (we assert cache keys exist in Redis).
    await read();

    const keyPattern = cacheKeyPatternForModel('AskbAgent');
    const hasCachedKeys = await redisHasAnyKey(redis, keyPattern);
    expect(hasCachedKeys).toBe(true);

    await prisma.askbAgent.update({
      where: { id: agentId },
      data: {
        configuration: {
          languageCode: 'hi',
          systemPromptOverride: 'PROMPT_NEW',
          allowedDomains: ['tenant-b.com'],
          arbitraryField: 'after-update',
        },
      },
      select: { id: true },
      ...uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: agentId }),
    });

    const after1 = await read();

    expect(after1?.configuration).toMatchObject({
      languageCode: 'hi',
      systemPromptOverride: 'PROMPT_NEW',
      arbitraryField: 'after-update',
    });

    // Even multiple refreshes should keep returning the updated value.
    await read();
    const after2 = await read();
    expect(after2?.configuration).toMatchObject({
      languageCode: 'hi',
      systemPromptOverride: 'PROMPT_NEW',
      arbitraryField: 'after-update',
    });
  });
  },
);
