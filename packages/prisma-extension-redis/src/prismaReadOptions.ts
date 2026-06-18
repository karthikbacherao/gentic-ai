import { isRedisCacheEnabled } from './factory';

/** Pass on Prisma read queries that must bypass prisma-extension-redis auto-cache. */
export const prismaUncached = { cache: false } as const;

/**
 * Merge `cache: false` into a Prisma read args object when the Redis cache extension is active.
 * When Redis is disabled, returns args unchanged so vanilla Prisma does not reject unknown fields.
 */
export function prismaUncachedArgs<T extends object>(args: T): T {
  if (!isRedisCacheEnabled()) {
    return args;
  }
  return { ...args, cache: false } as T;
}
