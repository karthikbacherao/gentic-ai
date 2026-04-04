import { Prisma } from '@prisma/client/extension';
import { Redis } from 'iovalkey';
import {
  invalidateCachePatterns,
  invalidationPatternsForMutation,
  shouldRunInvalidation,
} from './cascadeInvalidation';
import { isModelInRedisSkipInvalidationList } from './models';

/**
 * Runs after successful writes: SCAN+UNLINK cache keys for this model and cascaded models.
 * Use the same Redis URL as {@link createRedisExtension} (separate TCP connection is OK).
 * Models in {@link REDIS_SKIP_INVALIDATION} rely on {@link uncacheOptionsForModel} at call sites instead.
 */
export function createCascadeInvalidationExtension(redisUrl: string) {
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  });

  return Prisma.defineExtension({
    name: 'cascade-cache-invalidation',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const result = await query(args);
          if (!shouldRunInvalidation(operation)) {
            return result;
          }
          if (isModelInRedisSkipInvalidationList(model)) {
            return result;
          }
          const patterns = invalidationPatternsForMutation(model);
          await invalidateCachePatterns(redis, patterns);
          return result;
        },
      },
    },
  });
}
