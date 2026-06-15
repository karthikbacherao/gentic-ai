/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fetchAgentKnowledgeInput } from '@/lib/user-section/fetch-agent-knowledge';

describe('fetchAgentKnowledgeInput', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('returns empty regions when userId is missing', async () => {
    const result = await fetchAgentKnowledgeInput({
      tenantId: 'tenant-a',
      agentId: 'agent-1',
    });
    expect(result.regions).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('maps KaaS initial_prompt_context regions to AgentKnowledgeInput', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        queryMode: 'initial_prompt_context',
        regions: [
          {
            regionId: 'region-1',
            title: 'Product catalog',
            category: 'products',
            content: 'Widget Pro overview.',
            nodeId: 'node-1',
            updatedAt: '2026-06-07T10:00:00.000Z',
          },
        ],
      }),
    } as Response);

    const result = await fetchAgentKnowledgeInput({
      tenantId: 'tenant-a',
      agentId: 'agent-1',
      userId: 'user-1',
      knowledgeCollectionId: 'collection-abc',
    });

    expect(result.regions).toHaveLength(1);
    expect(result.regions[0]?.title).toBe('Product catalog');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/kaas/query'),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('initial_prompt_context'),
      }),
    );
    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: expect.stringContaining('collection-abc'),
      }),
    );
  });

  it('returns empty regions when KaaS fetch fails', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'error',
    } as Response);

    const result = await fetchAgentKnowledgeInput({
      tenantId: 'tenant-a',
      agentId: 'agent-1',
      userId: 'user-1',
    });

    expect(result.regions).toEqual([]);
  });
});
