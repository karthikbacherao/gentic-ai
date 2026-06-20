import type { PrismaClient } from '@prisma/client';
import { createCascadeInvalidationExtension } from './invalidationExtension';
import { createRedisExtension } from './redisConfig';
import { Redis } from 'iovalkey';

/**
 * Opt-in: set `REDIS_URL` or `PRISMA_REDIS_URL` (TCP `redis://` / `rediss://`).
 * Set `PRISMA_REDIS_CACHE=false` to disable caching while keeping env vars for other tools (e.g. Upstash REST).
 */
export function isRedisCacheEnabled(): boolean {
  if (process.env.PRISMA_REDIS_CACHE === 'false') {
    return false;
  }
  const url = process.env.REDIS_URL || process.env.PRISMA_REDIS_URL;
  return typeof url === 'string' && url.length > 0;
}

export function getRedisUrlForPrisma(): string {
  return process.env.REDIS_URL || process.env.PRISMA_REDIS_URL || '';
}

/**
 * Redis auto-cache (prisma-extension-redis) + post-write cascade invalidation.
 * Order: inner = cache reads/writes; outer = invalidate after mutations.
 */
export function extendPrismaWithRedisCache(base: PrismaClient, redisUrl: string) {
  const redisExt = createRedisExtension(redisUrl);
  const invExt = createCascadeInvalidationExtension(redisUrl);
  return base.$extends(redisExt).$extends(invExt);
}

/**
 * Helper for regression tests and ops tooling to directly interact with Redis.
 * This is the same Redis backend the Prisma cache extension uses.
 */
export function createRedisClient(redisUrl: string): Redis {
  return new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    connectTimeout: 10_000,
    retryStrategy: (times) => {
      if (times > 3) return null;
      return Math.min(times * 200, 2_000);
    },
  });
}
