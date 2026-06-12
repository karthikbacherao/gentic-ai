/** Pass on Prisma read queries that must bypass prisma-extension-redis auto-cache. */
export const prismaUncached = { cache: false } as const;

/**
 * Merge `cache: false` into a Prisma read args object.
 * Cast is required because base Prisma types do not declare extension cache fields.
 */
export function prismaUncachedArgs<T extends object>(args: T): T {
  return { ...args, cache: false } as T;
}
