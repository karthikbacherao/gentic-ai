import type { Redis } from 'iovalkey';
import { unlinkPatterns } from 'prisma-extension-redis';

/** Default cache key prefix used by prisma-extension-redis (must match CacheConfig.cacheKey.prefix). */
export const DEFAULT_CACHE_KEY_PREFIX = 'prisma';

/** Redis SCAN pattern for all auto-cache keys for a Prisma model. */
export function cacheKeyPatternForModel(
  model: string,
  prefix: string = DEFAULT_CACHE_KEY_PREFIX
): string {
  // prisma-extension-redis turns the model name into the value-segment of the cache key
  // using `cacheKey.case` (we configure this to CAMEL_CASE).
  // That means `AskbAgent` becomes `askbAgent`, `WAKnowledgeSource` becomes `waKnowledgeSource`, etc.
  return `${prefix}:${toPrismaCamelCasedModelValue(model)}:*`;
}

function toPrismaCamelCasedModelValue(model: string): string {
  if (!model) return model;

  // Split PascalCase (with possible acronym blocks) into word tokens.
  // Boundary rules:
  // - lower -> upper : boundary before upper
  // - upper -> upper followed by lower : boundary before upper (acronym end)
  const words: string[] = [];
  let start = 0;

  for (let i = 1; i < model.length; i++) {
    const prev = model[i - 1];
    const curr = model[i];
    const next = model[i + 1];

    const isPrevLower = prev >= 'a' && prev <= 'z';
    const isCurrUpper = curr >= 'A' && curr <= 'Z';
    const isNextLower = next ? next >= 'a' && next <= 'z' : false;

    if (!isCurrUpper) continue;

    const boundary = isPrevLower || isNextLower;
    if (boundary) {
      words.push(model.slice(start, i));
      start = i;
    }
  }

  words.push(model.slice(start));

  if (words.length === 0) return model;
  const [first, ...rest] = words;

  const firstLower = first.toLowerCase();
  const restCapitalized = rest
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join('');

  return `${firstLower}${restCapitalized}`;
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
  // prisma-extension-redis may provide the model name using different casing
  // depending on the Prisma client property used (e.g. `askbAgent` vs `AskbAgent`).
  // Do a case-insensitive lookup to ensure invalidation always triggers.
  const matchedModelKey = Object.keys(MUTATION_INVALIDATION_CASCADE).find(
    (k) => k.toLowerCase() === model.toLowerCase()
  );
  const targets = matchedModelKey ? MUTATION_INVALIDATION_CASCADE[matchedModelKey] : undefined;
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
