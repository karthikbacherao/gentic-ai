import { describe, it, expect } from 'vitest';
import { rerankResults, DEFAULT_RERANKER_CONFIG, type RerankerConfig } from '@/lib/services/reranker';
import type { SearchResult } from '@/lib/services/search';

const baseResults: SearchResult[] = [
  {
    id: '1',
    content: 'Askable voice AI for ecommerce websites',
    metadata: { title: 'Askable Voice AI', views: 100 },
    score: 0.7,
    url: 'https://example.com/a',
    websiteId: 'site-a',
    urlId: 'url-a',
    provider: 'test',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    content: 'Plain FAQ page',
    metadata: { title: 'FAQ', views: 10 },
    score: 0.4,
    url: 'https://example.com/b',
    websiteId: 'site-a',
    urlId: 'url-b',
    provider: 'test',
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(), // older
    updatedAt: new Date().toISOString(),
  },
];

describe('Knowledge Service reranker (UT-KS-001/003/004)', () => {
  it('falls back to original scores when disabled', async () => {
    const results = await rerankResults(baseResults, 'voice ai ecommerce', {
      ...DEFAULT_RERANKER_CONFIG,
      enabled: false,
    });

    expect(results[0].rerankScore).toBe(baseResults[0].score);
    expect(results[0].rerankMethod).toBe('none');
  });

  it('applies hybrid-score recency and content length boosts (UT-KS-001)', async () => {
    const config: RerankerConfig = {
      ...DEFAULT_RERANKER_CONFIG,
      enabled: true,
      method: 'hybrid-score',
      boostFactors: {
        ...DEFAULT_RERANKER_CONFIG.boostFactors!,
        recency: 0.5,
        contentLength: 0.1,
      },
    };

    const results = await rerankResults(baseResults, 'voice ai ecommerce', config);

    // Newer, richer document should have equal or higher rerankScore than original
    const newer = results.find((r) => r.id === '1')!;
    const older = results.find((r) => r.id === '2')!;

    expect(newer.rerankScore).toBeGreaterThanOrEqual(baseResults[0].score);
    expect(newer.rerankScore).toBeGreaterThan(older.rerankScore);
  });

  it('preserves deterministic ordering for identical scores (UT-KS-004)', async () => {
    const equalScoreResults: SearchResult[] = [
      { ...baseResults[0], id: 'a', score: 0.5 },
      { ...baseResults[0], id: 'b', score: 0.5 },
    ];

    const config: RerankerConfig = {
      ...DEFAULT_RERANKER_CONFIG,
      enabled: true,
      method: 'hybrid-score',
    };

    const firstRun = await rerankResults(equalScoreResults, 'voice', config);
    const secondRun = await rerankResults(equalScoreResults, 'voice', config);

    expect(firstRun.map((r) => r.id)).toEqual(secondRun.map((r) => r.id));
  });
});

