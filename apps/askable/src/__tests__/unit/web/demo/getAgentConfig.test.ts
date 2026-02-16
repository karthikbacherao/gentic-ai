import { describe, it, expect, vi, afterEach } from 'vitest';
import { getAgentConfig } from '@/app/demo/[slug]/getAgentConfig';

vi.mock('@/lib/redis', () => ({
  default: {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  },
}));

// UT-DEMO-CUST-001/002: getAgentConfig behaviour

describe('getAgentConfig', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch as typeof fetch;
    vi.restoreAllMocks();
  });

  it('fetches agent config for a given slug (UT-DEMO-CUST-001)', async () => {
    const mockResponse = {
      agent_persona: { agent_name: 'Test Agent', persona: '', role: '', voice_tone: '' },
      business_info: {},
      product_categories: {},
      popular_categories: [],
      agentPrompt: 'test',
      slug: 'test-slug',
      screenshot_url: '',
      original_url: 'https://example.com',
      timestamp: new Date().toISOString(),
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    } as any);

    const result = await getAgentConfig('test-slug');
    expect(result.slug).toBe('test-slug');
    expect(result.isLegacyAgent).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://gentic.in/api/get-agent-config/test-slug',
      expect.any(Object),
    );
  });

  it('throws when response is not ok (UT-DEMO-CUST-002)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      statusText: 'Not Found',
    } as any);

    await expect(getAgentConfig('bad-slug')).rejects.toThrow(/failed to fetch agent config/i);
  });
});

