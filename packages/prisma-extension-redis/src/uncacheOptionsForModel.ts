import { isModelInRedisSkipInvalidationList } from './models';

export type PrismaWithRedisUncacheHelpers = {
  getKey: (input: {
    params: Record<string, string>[];
    model?: string;
    operation?: string;
  }) => string;
  getAutoKey: (input: { args: object; model: string; operation: string }) => string;
};

export type UncacheOptionsForModelInput = {
  /** Prisma delegate model name, e.g. `AskbAgent`. Must appear in {@link REDIS_SKIP_INVALIDATION}. */
  model: string;
  /** Primary key value for `findUnique({ where: { id } })` style invalidation. */
  id: string;
  /** Extra auto-cached `findUnique` arg objects (e.g. same `select` as a GET handler). */
  findUniqueArgsVariants?: readonly object[];
};

/**
 * Build prisma-extension-redis `uncache` for models in {@link REDIS_SKIP_INVALIDATION} only.
 * Uses `getAutoKey` (auto-cache keys) plus README-style `getKey` with `{ prisma: model, id }`.
 */
export function uncacheOptionsForModel(
  prisma: unknown,
  input: UncacheOptionsForModelInput
): { uncache: { uncacheKeys: string[]; hasPattern: boolean } } | Record<string, never> {
  if (!isModelInRedisSkipInvalidationList(input.model)) {
    throw new Error(
      `[uncacheOptionsForModel] model "${input.model}" is not in REDIS_SKIP_INVALIDATION; manual uncache is only allowed for those models`
    );
  }

  const p = prisma as Partial<PrismaWithRedisUncacheHelpers>;
  if (typeof p.getAutoKey !== 'function' || typeof p.getKey !== 'function') {
    return {};
  }

  const model = input.model;
  const id = input.id.trim();
  const { getAutoKey, getKey } = p;

  const autoKeys: string[] = [
    getAutoKey({
      model,
      operation: 'findUnique',
      args: { where: { id } },
    }),
  ];

  for (const args of input.findUniqueArgsVariants ?? []) {
    autoKeys.push(
      getAutoKey({
        model,
        operation: 'findUnique',
        args,
      })
    );
  }

  const manualKey = getKey({
    params: [{ prisma: model }, { id }],
    operation: 'findUnique',
  });

  const uncacheKeys = [...new Set([...autoKeys, manualKey])];

  return {
    uncache: {
      uncacheKeys,
      hasPattern: false,
    },
  };
}
