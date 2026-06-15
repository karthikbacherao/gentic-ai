/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  runMemSessionInitQuery: vi.fn(),
  getAskableMemService: vi.fn(),
}));

vi.mock('@repo/lib/gentic/mem', () => ({
  runMemSessionInitQuery: mocks.runMemSessionInitQuery,
}));

vi.mock('@/lib/voice-agent-mem', () => ({
  getAskableMemService: mocks.getAskableMemService,
}));

vi.mock('@/lib/utils/logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

import { fetchMemSessionContext } from '@/lib/user-section/mem-session-client';

const memPayload = {
  queryProfile: 'session_init' as const,
  longTerm: {
    userSummary: 'Prefers email',
    conversationSummaries: [],
    stableFacts: [],
  },
  shortTerm: { sessionNotes: [] },
  planJson: { nodeCounts: { profile: 2 }, tokenBudget: 1200 },
  latencyMs: 3,
};

describe('fetchMemSessionContext', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.AGENT_MEM_BASE_URL;
    mocks.getAskableMemService.mockReturnValue({ query: vi.fn() });
    mocks.runMemSessionInitQuery.mockResolvedValue(memPayload);
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('uses HTTP transport when AGENT_MEM_BASE_URL is set and response has nodes', async () => {
    process.env.AGENT_MEM_BASE_URL = 'http://agent-mem.test';
    process.env.AGENT_MEM_API_TOKEN = 'token-1';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, ...memPayload }),
      } as Response),
    );

    const result = await fetchMemSessionContext({
      tenantId: 'tenant-1',
      userId: 'user-1',
      sessionId: 'sess-1',
      agentId: 'agent-1',
    });

    expect(result?.longTerm.userSummary).toBe('Prefers email');
    expect(fetch).toHaveBeenCalledWith(
      'http://agent-mem.test/api/mem/session-context',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer token-1',
          'X-Tenant-Id': 'tenant-1',
        }),
      }),
    );
    expect(mocks.runMemSessionInitQuery).not.toHaveBeenCalled();
  });

  it('falls back to local redis when HTTP returns empty plan', async () => {
    process.env.AGENT_MEM_BASE_URL = 'http://agent-mem.test';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          ...memPayload,
          planJson: { nodeCounts: {}, tokenBudget: 1200 },
        }),
      } as Response),
    );

    const result = await fetchMemSessionContext({
      tenantId: 'tenant-1',
      userId: 'user-1',
    });

    expect(mocks.runMemSessionInitQuery).toHaveBeenCalled();
    expect(result?.longTerm.userSummary).toBe('Prefers email');
  });

  it('uses local redis when AGENT_MEM_BASE_URL is unset', async () => {
    const result = await fetchMemSessionContext({
      tenantId: 'tenant-1',
      userId: 'user-1',
    });

    expect(mocks.runMemSessionInitQuery).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ tenantId: 'tenant-1', actorType: 'external_api' }),
      expect.objectContaining({ userId: 'user-1', maxTokens: 1200 }),
    );
    expect(result).toEqual(memPayload);
  });
});
