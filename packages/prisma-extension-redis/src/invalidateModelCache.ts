import { cacheKeyPatternForModel, invalidateCachePatterns } from './cascadeInvalidation';
import { createRedisClient, getRedisUrlForPrisma, isRedisCacheEnabled } from './factory';

/**
 * SCAN+UNLINK all prisma-extension-redis keys for a model (e.g. after create when
 * `REDIS_SKIP_INVALIDATION` blocks cascade and `uncache` cannot cover findMany).
 */
export async function invalidateModelCache(model: string): Promise<void> {
  if (!isRedisCacheEnabled()) {
    return;
  }
  const redisUrl = getRedisUrlForPrisma();
  if (!redisUrl) {
    return;
  }

  const redis = createRedisClient(redisUrl);
  try {
    await invalidateCachePatterns(redis, [cacheKeyPatternForModel(model)]);
  } finally {
    redis.disconnect();
  }
}
