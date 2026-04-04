import {
  CacheCase,
  PrismaExtensionRedis,
  type AutoCacheConfig,
  type CacheConfig,
} from 'prisma-extension-redis';
import type { RedisOptions } from 'iovalkey';
import { EXCLUDED_FROM_AUTO_CACHE } from './models';

/** TTL seconds — hot agent config (widget, voice, WS, Exotel connect). */
export const TTL_ASKB_AGENT_HOT = 60 * 60 * 24 * 7; // 7 days

/** Stale-while-revalidate: serve stale for this many seconds after TTL expiry. */
export const SWR_ASKB_AGENT_HOT = 30; // 30 seconds

export const TTL_ASKB_WEBSITE = 3600;
export const SWR_ASKB_WEBSITE = 30;

export const TTL_ASKB_KNOWLEDGE_SOURCE = 1800;
export const SWR_ASKB_KNOWLEDGE_SOURCE = 30;

export const TTL_ASKB_SETTINGS = 900;
export const SWR_ASKB_SETTINGS = 30;

export const TTL_ASKB_USER_ROLE = 300;
export const SWR_ASKB_USER_ROLE = 30;

export const TTL_ASKB_DISCOVERED_URL = 1800;
export const SWR_ASKB_DISCOVERED_URL = 30;

export const TTL_WA_AGENT = 3600;
export const SWR_WA_AGENT = 30;

export const TTL_WA_KNOWLEDGE_SOURCE = 1800;
export const SWR_WA_KNOWLEDGE_SOURCE = 30;

export function buildAutoCacheConfig(): AutoCacheConfig {
  return {
    excludedModels: [...EXCLUDED_FROM_AUTO_CACHE],
    models: [
      {
        model: 'AskbAgent',
        ttl: TTL_ASKB_AGENT_HOT,
        stale: SWR_ASKB_AGENT_HOT,
        // Exclude all write operations from triggering an invalidation
        excludedOperations: [
          'create', 
          'update', 
          'updateMany', 
          'upsert', 
          'delete', 
          'deleteMany'
        ],
      },
      {
        model: 'AskbWebsite',
        ttl: TTL_ASKB_WEBSITE,
        stale: SWR_ASKB_WEBSITE,
      },
      {
        model: 'AskbKnowledgeSource',
        ttl: TTL_ASKB_KNOWLEDGE_SOURCE,
        stale: SWR_ASKB_KNOWLEDGE_SOURCE,
      },
      {
        model: 'AskbSettings',
        ttl: TTL_ASKB_SETTINGS,
        stale: SWR_ASKB_SETTINGS,
      },
      {
        model: 'AskbUserRole',
        ttl: TTL_ASKB_USER_ROLE,
        stale: SWR_ASKB_USER_ROLE,
      },
      {
        model: 'AskbDiscoveredUrl',
        ttl: TTL_ASKB_DISCOVERED_URL,
        stale: SWR_ASKB_DISCOVERED_URL,
      },
      {
        model: 'WAAgent',
        ttl: TTL_WA_AGENT,
        stale: SWR_WA_AGENT,
      },
      {
        model: 'WAKnowledgeSource',
        ttl: TTL_WA_KNOWLEDGE_SOURCE,
        stale: SWR_WA_KNOWLEDGE_SOURCE,
      },
    ],
    ttl: 300,
    stale: 30,
  };
}

export function buildCacheConfig(): CacheConfig {
  return {
    auto: buildAutoCacheConfig(),
    type: 'JSON',
    ttl: 300,
    stale: 30,
    cacheKey: {
      delimiter: ':',
      case: CacheCase.CAMEL_CASE,
      prefix: 'prisma',
    },
    onError: (err) => {
      console.error('[prisma-extension-redis] cache error', err);
    },
  };
}

export function createRedisExtension(
  redisUrl: string
): ReturnType<typeof PrismaExtensionRedis> {
  return PrismaExtensionRedis({
    config: buildCacheConfig(),
    // iovalkey accepts a connection string at runtime; typings expect RedisOptions.
    client: redisUrl as unknown as RedisOptions,
  });
}
