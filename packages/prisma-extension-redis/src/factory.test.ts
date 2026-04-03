import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { extendPrismaWithRedisCache, getRedisUrlForPrisma, isRedisCacheEnabled } from './factory';

describe('factory – redis cache wiring', () => {
  const OLD = {
    REDIS_URL: process.env.REDIS_URL,
    PRISMA_REDIS_URL: process.env.PRISMA_REDIS_URL,
    PRISMA_REDIS_CACHE: process.env.PRISMA_REDIS_CACHE,
  };

  function resetEnv() {
    process.env.REDIS_URL = OLD.REDIS_URL;
    process.env.PRISMA_REDIS_URL = OLD.PRISMA_REDIS_URL;
    process.env.PRISMA_REDIS_CACHE = OLD.PRISMA_REDIS_CACHE;
  }

  afterEach(() => {
    resetEnv();
  });

  it('isRedisCacheEnabled is false by default when no URLs are set', () => {
    delete process.env.REDIS_URL;
    delete process.env.PRISMA_REDIS_URL;
    delete process.env.PRISMA_REDIS_CACHE;

    expect(isRedisCacheEnabled()).toBe(false);
  });

  it('isRedisCacheEnabled is false when PRISMA_REDIS_CACHE=false even if URL exists', () => {
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.PRISMA_REDIS_CACHE = 'false';

    expect(isRedisCacheEnabled()).toBe(false);
  });

  it('isRedisCacheEnabled is true when a Redis URL is present and cache flag not disabled', () => {
    process.env.REDIS_URL = 'redis://localhost:6379';
    delete process.env.PRISMA_REDIS_CACHE;

    expect(isRedisCacheEnabled()).toBe(true);
  });

  it('getRedisUrlForPrisma prefers REDIS_URL then PRISMA_REDIS_URL', () => {
    delete process.env.REDIS_URL;
    delete process.env.PRISMA_REDIS_URL;
    expect(getRedisUrlForPrisma()).toBe('');

    process.env.PRISMA_REDIS_URL = 'redis://prisma.example:6379';
    expect(getRedisUrlForPrisma()).toBe('redis://prisma.example:6379');

    process.env.REDIS_URL = 'redis://primary.example:6379';
    expect(getRedisUrlForPrisma()).toBe('redis://primary.example:6379');
  });

  it('extendPrismaWithRedisCache composes cache and invalidation extensions', () => {
    const innerClient = { clientTag: 'cache-layer' } as const;
    const finalClient = { clientTag: 'cache+invalidate-layer' } as const;

    const base = {
      $extends: vi
        .fn()
        // first call: apply Redis cache extension, return inner client that still has $extends
        .mockReturnValueOnce({
          ...innerClient,
          $extends: vi.fn().mockReturnValueOnce(finalClient as unknown as PrismaClient),
        } as unknown as PrismaClient)
        // defensive fallback (should not be used in this path)
        .mockReturnValue(finalClient as unknown as PrismaClient),
    } as unknown as PrismaClient;

    const result = extendPrismaWithRedisCache(base, 'redis://example');

    expect((base.$extends as any)).toHaveBeenCalledTimes(1);
    expect(result).toBe(finalClient);
  });
});

