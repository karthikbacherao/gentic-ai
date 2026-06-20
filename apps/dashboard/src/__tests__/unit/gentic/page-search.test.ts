import { describe, expect, it } from 'vitest';
import { searchGenticOperatorPages } from '@/lib/gentic/search/page-search';

describe('searchGenticOperatorPages', () => {
  it('returns overview for home-related queries', () => {
    const results = searchGenticOperatorPages('overview');
    expect(results[0]?.path).toBe('/');
  });

  it('matches longer description keywords', () => {
    const results = searchGenticOperatorPages('markdown workflow');
    expect(results.some((row) => row.path === '/workflows')).toBe(true);
  });

  it('returns empty results for blank query', () => {
    expect(searchGenticOperatorPages('   ')).toEqual([]);
  });
});
