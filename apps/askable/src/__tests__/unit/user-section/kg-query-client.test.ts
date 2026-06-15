/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fetchInitialPromptContext } from '@/lib/user-section/kg-query-client';

describe('fetchInitialPromptContext', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    process.env.KNOWLEDGE_SOURCE_BASE_URL = 'http://kaas.test';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('returns empty regions on HTTP error', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 503,
      text: async () => 'unavailable',
    } as Response);

    const result = await fetchInitialPromptContext({
      tenantId: 'tenant-a',
      userId: 'user-1',
      agentId: 'agent-1',
    });

    expect(result.regions).toEqual([]);
  });

  it('returns empty regions when success is false', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: false,
        queryMode: 'initial_prompt_context',
        error: 'forbidden',
      }),
    } as Response);

    const result = await fetchInitialPromptContext({
      tenantId: 'tenant-a',
      userId: 'user-1',
      agentId: 'agent-1',
    });

    expect(result.regions).toEqual([]);
  });

  it('maps successful regions and strips transport fields', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        queryMode: 'initial_prompt_context',
        regions: [
          {
            regionId: 'region-1',
            title: 'Returns policy',
            category: 'policy',
            content: '30-day returns.',
            nodeId: 'node-1',
            updatedAt: '2026-06-07T10:00:00.000Z',
            sourceRefs: ['doc-1'],
          },
        ],
        cacheHit: true,
      }),
    } as Response);

    const result = await fetchInitialPromptContext({
      tenantId: 'tenant-a',
      userId: 'user-1',
      agentId: 'agent-1',
      knowledgeCollectionId: 'col-9',
      maxTokens: 1500,
    });

    expect(result.regions).toEqual([
      {
        regionId: 'region-1',
        title: 'Returns policy',
        category: 'policy',
        content: '30-day returns.',
        sourceRefs: ['doc-1'],
      },
    ]);
    expect(fetch).toHaveBeenCalledWith(
      'http://kaas.test/api/kaas/query',
      expect.objectContaining({
        body: expect.stringContaining('"maxTokens":1500'),
      }),
    );
  });

  it('returns empty regions on network failure', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    const result = await fetchInitialPromptContext({
      tenantId: 'tenant-a',
      userId: 'user-1',
      agentId: 'agent-1',
    });

    expect(result.regions).toEqual([]);
  });
});
