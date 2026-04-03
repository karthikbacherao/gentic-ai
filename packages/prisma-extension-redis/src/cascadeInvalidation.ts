import type Redis from 'iovalkey';
import { unlinkPatterns } from 'prisma-extension-redis';

/** Default cache key prefix used by prisma-extension-redis (must match CacheConfig.cacheKey.prefix). */
export const DEFAULT_CACHE_KEY_PREFIX = 'prisma';

/** Redis SCAN pattern for all auto-cache keys for a Prisma model. */
export function cacheKeyPatternForModel(
  model: string,
  prefix: string = DEFAULT_CACHE_KEY_PREFIX
): string {
  return `${prefix}:${model}:*`;
}

/**
 * After a write on `sourceModel`, delete cached read keys for these logical models (cascade).
 * Example: updating a website invalidates website rows plus dependent agent/discovered-url caches.
 */
export const MUTATION_INVALIDATION_CASCADE: Record<string, string[]> = {
  AskbWebsite: ['AskbWebsite', 'AskbAgent', 'AskbDiscoveredUrl'],
  AskbKnowledgeSource: ['AskbKnowledgeSource', 'AskbAgent'],
  AskbAgent: ['AskbAgent'],
  AskbSettings: ['AskbSettings'],
  AskbUserRole: ['AskbUserRole'],
  AskbDiscoveredUrl: ['AskbDiscoveredUrl'],
  WAAgent: ['WAAgent'],
  WAKnowledgeSource: ['WAKnowledgeSource'],
};

const WRITE_OPERATIONS = new Set([
  'create',
  'update',
  'delete',
  'upsert',
  'createMany',
  'updateMany',
  'deleteMany',
]);

export function invalidationPatternsForMutation(
  model: string,
  prefix: string = DEFAULT_CACHE_KEY_PREFIX
): string[] {
  const targets = MUTATION_INVALIDATION_CASCADE[model];
  if (!targets?.length) {
    return [];
  }
  return targets.map((m) => cacheKeyPatternForModel(m, prefix));
}

/**
 * Remove cached query results matching patterns (SCAN + UNLINK).
 * Fails open: logs and does not throw so the originating DB write still succeeds.
 */
export async function invalidateCachePatterns(
  redis: Redis,
  patterns: string[],
  log?: (msg: string, meta?: Record<string, unknown>) => void
): Promise<void> {
  if (patterns.length === 0) return;
  try {
    await Promise.all(unlinkPatterns({ redis, patterns }));
  } catch (e) {
    (log ?? console.error)('[prisma-extension-redis] cache invalidation failed', {
      error: e instanceof Error ? e.message : String(e),
      patterns,
    });
  }
}

export function shouldRunInvalidation(operation: string): boolean {
  return WRITE_OPERATIONS.has(operation);
}
