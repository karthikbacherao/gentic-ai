import type { PrismaClient } from '@prisma/client';
import { createCascadeInvalidationExtension } from './invalidationExtension';
import { createRedisExtension } from './redisConfig';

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
