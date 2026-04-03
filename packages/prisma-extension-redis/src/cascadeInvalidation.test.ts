import { describe, expect, it } from 'vitest';
import {
  cacheKeyPatternForModel,
  invalidationPatternsForMutation,
  MUTATION_INVALIDATION_CASCADE,
} from './cascadeInvalidation';

describe('cascadeInvalidation', () => {
  it('builds scan patterns for AskbAgent writes', () => {
    expect(invalidationPatternsForMutation('AskbAgent')).toEqual(['prisma:AskbAgent:*']);
  });

  it('cascades AskbWebsite to agents and discovered urls', () => {
    const p = invalidationPatternsForMutation('AskbWebsite');
    expect(p).toContain('prisma:AskbWebsite:*');
    expect(p).toContain('prisma:AskbAgent:*');
    expect(p).toContain('prisma:AskbDiscoveredUrl:*');
    expect(MUTATION_INVALIDATION_CASCADE.AskbWebsite?.length).toBe(3);
  });

  it('returns empty for uncached models', () => {
    expect(invalidationPatternsForMutation('User')).toEqual([]);
  });

  it('cacheKeyPatternForModel matches extension prefix', () => {
    expect(cacheKeyPatternForModel('AskbAgent')).toBe('prisma:AskbAgent:*');
  });
});
