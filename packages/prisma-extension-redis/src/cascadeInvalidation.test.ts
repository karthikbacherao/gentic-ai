import { describe, expect, it } from 'vitest';
import {
  cacheKeyPatternForModel,
  invalidationPatternsForMutation,
  MUTATION_INVALIDATION_CASCADE,
  shouldRunInvalidation,
} from './cascadeInvalidation';

describe('cascadeInvalidation', () => {
  it('builds scan patterns for AskbAgent writes', () => {
    expect(invalidationPatternsForMutation('AskbAgent')).toEqual(['prisma:askbAgent:*']);
  });

  it('is case-insensitive for AskbAgent writes', () => {
    expect(invalidationPatternsForMutation('askbAgent')).toEqual(['prisma:askbAgent:*']);
  });

  it('cascades AskbWebsite to agents and discovered urls', () => {
    const p = invalidationPatternsForMutation('AskbWebsite');
    expect(p).toContain('prisma:askbWebsite:*');
    expect(p).toContain('prisma:askbAgent:*');
    expect(p).toContain('prisma:askbDiscoveredUrl:*');
    expect(MUTATION_INVALIDATION_CASCADE.AskbWebsite?.length).toBe(3);
  });

  it('returns empty for uncached models', () => {
    expect(invalidationPatternsForMutation('User')).toEqual([]);
  });

  it('cacheKeyPatternForModel matches extension prefix', () => {
    expect(cacheKeyPatternForModel('AskbAgent')).toBe('prisma:askbAgent:*');
  });

  it('runs invalidation only for write operations', () => {
    expect(shouldRunInvalidation('create')).toBe(true);
    expect(shouldRunInvalidation('update')).toBe(true);
    expect(shouldRunInvalidation('delete')).toBe(true);
    expect(shouldRunInvalidation('upsert')).toBe(true);
    expect(shouldRunInvalidation('createMany')).toBe(true);
    expect(shouldRunInvalidation('updateMany')).toBe(true);
    expect(shouldRunInvalidation('deleteMany')).toBe(true);

    expect(shouldRunInvalidation('findUnique' as any)).toBe(false);
    expect(shouldRunInvalidation('findMany' as any)).toBe(false);
  });
});
