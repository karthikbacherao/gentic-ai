import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@repo/database/client';
import {
  cacheKeyPatternForModel,
  createRedisClient,
  extendPrismaWithRedisCache,
  invalidateCachePatterns,
} from '@repo/prisma-extension-redis';

async function redisHasAnyKey(redis: any, match: string): Promise<boolean> {
  // iovalkey's scanStream is streaming; resolve as soon as we see any key.
  return await new Promise<boolean>((resolve, reject) => {
    let settled = false;
    try {
      const stream = redis.scanStream({ match });
      stream.on('data', (keys: string[]) => {
        if (settled) return;
        if (keys?.length) {
          settled = true;
          resolve(true);
          // best-effort: stop stream early
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          if ((stream as any).destroy) (stream as any).destroy();
        }
      });
      stream.on('end', () => {
        if (settled) return;
        settled = true;
        resolve(false);
      });
      stream.on('error', (err: unknown) => {
        if (settled) return;
        settled = true;
        reject(err);
      });
    } catch (e) {
      reject(e);
    }
  });
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

/**
 * AS-PERF-2-1: Validates the **Redis read cache + post-write invalidation** stack only.
 * All reads use `extendPrismaWithRedisCache` (same as production): warm cache → mutate row →
 * next reads must not see stale JSON (cascade invalidation after update). No uncached Prisma
 * bypass and no manual `invalidateCachePatterns` after the update (that would hide a broken invalidation path).
 */
describe('AS-PERF-2-1 regression: agent config cache reflects updates', () => {
  const dbUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  const redisUrl = process.env.REDIS_URL || process.env.PRISMA_REDIS_URL || 'redis://localhost:6379/1';

  const tenantId = `test-redis-cache-tenant-${Date.now()}`;
  const userId = `test-redis-cache-user-${Date.now()}`;
  const agentId = `test-redis-cache-agent-${Date.now()}`;

  /** Raw client only passed into `extendPrismaWithRedisCache`; all assertions go through `prisma` (cached path). */
  let base: PrismaClient;
  let prisma: ReturnType<typeof extendPrismaWithRedisCache> & PrismaClient;
  let redis: ReturnType<typeof createRedisClient>;

  beforeAll(async () => {
    if (!dbUrl) throw new Error('Missing DATABASE_URL/TEST_DATABASE_URL for regression test');
    redis = createRedisClient(redisUrl);

    // Ensure Prisma cache is enabled (tests depend on this path).
    // If you're running Redis-less CI, this test will fail (which is desired for regression coverage).
    delete process.env.PRISMA_REDIS_CACHE;

    base = new PrismaClient({
      datasources: {
        db: { url: dbUrl },
      },
    });

    prisma = extendPrismaWithRedisCache(base, redisUrl) as any;
    await prisma.$connect();

    // Remove any previous cache entries for AskbAgent.
    await invalidateCachePatterns(redis as any, [cacheKeyPatternForModel('AskbAgent')]);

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
  });

  afterAll(async () => {
    try {
      await prisma.askbAgent.deleteMany({ where: { id: agentId } });
      await prisma.$disconnect();
      await base.$disconnect();
    } finally {
      // iovalkey doesn't always expose a destroy; best-effort cleanup
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((redis as any).disconnect) (redis as any).disconnect();
    }
  });

  it('returns updated configuration after write (no stale reads)', async () => {
    const read = async () => {
      return await prisma.askbAgent.findUnique({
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
    const second = await read();
		//console.log('second - ', JSON.stringify(second, null, 2));

    const keyPattern = cacheKeyPatternForModel('AskbAgent');
		//console.log('cache key pattern - ', keyPattern);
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
    });

		//console.log('cache key pattern - ', keyPattern);
    //const hasKey = await redisHasAnyKey(redis, keyPattern);
		//console.log('has key - ', hasKey);

		await sleep(2);

    // Next reads use the same Redis-backed client; must reflect the write (invalidation cleared stale keys).
    const after1 = await read();
		//console.log('after1 - ', JSON.stringify(after1, null, 2));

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
});

