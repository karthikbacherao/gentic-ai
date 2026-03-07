/**
 * Unit tests for AS-WS-2-8: GET /api/agents/[agentId]/leads.
 * Mocks conversation-summary to verify response shape { data: { completed, live } }.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/agents/[agentId]/leads/route';
import type { ConversationSummary } from '@/lib/conversation-summary';
import type { LiveLeadEntry } from '@/lib/conversation-summary';

const mockGetConversationSummariesByAgentId = vi.fn();
const mockGetLiveLeadsByAgentId = vi.fn();

vi.mock('@/lib/conversation-summary', () => ({
  getConversationSummariesByAgentId: (...args: unknown[]) =>
    mockGetConversationSummariesByAgentId(...args),
  getLiveLeadsByAgentId: (...args: unknown[]) => mockGetLiveLeadsByAgentId(...args),
}));

describe('GET /api/agents/[agentId]/leads (AS-WS-2-8)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetConversationSummariesByAgentId.mockResolvedValue([]);
    mockGetLiveLeadsByAgentId.mockResolvedValue([]);
  });

  it('returns 400 when agentId is missing', async () => {
    const res = await GET(
      new NextRequest('http://localhost/api/agents//leads'),
      { params: Promise.resolve({ agentId: '' }) }
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/agentId/);
  });

  it('returns data with completed and live arrays', async () => {
    const summaries: ConversationSummary[] = [
      {
        sessionId: 's1',
        summary: 'Summary one',
        timestamp: 1000,
        conversationType: 'website',
        agentId: 'agent-1',
      },
    ];
    const liveLeads: LiveLeadEntry[] = [
      {
        sessionId: 's2',
        collectedData: { name: 'Jane', email: 'jane@example.com' },
        timestamp: 2000,
        _live: true,
      },
    ];
    mockGetConversationSummariesByAgentId.mockResolvedValue(summaries);
    mockGetLiveLeadsByAgentId.mockResolvedValue(liveLeads);

    const res = await GET(
      new NextRequest('http://localhost/api/agents/agent-1/leads'),
      { params: Promise.resolve({ agentId: 'agent-1' }) }
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.data).toBeDefined();
    expect(data.data.completed).toHaveLength(1);
    expect(data.data.completed[0].sessionId).toBe('s1');
    expect(data.data.completed[0].summary).toBe('Summary one');
    expect(data.data.completed[0]._live).toBe(false);
    expect(data.data.live).toHaveLength(1);
    expect(data.data.live[0].sessionId).toBe('s2');
    expect(data.data.live[0].collectedData).toEqual({ name: 'Jane', email: 'jane@example.com' });
    expect(data.data.live[0]._live).toBe(true);

    expect(mockGetConversationSummariesByAgentId).toHaveBeenCalledWith('agent-1', 50);
    expect(mockGetLiveLeadsByAgentId).toHaveBeenCalledWith('agent-1', 30);
  });

  it('respects limit query param for completed (capped at 100)', async () => {
    const res = await GET(
      new NextRequest('http://localhost/api/agents/agent-1/leads?limit=200'),
      { params: Promise.resolve({ agentId: 'agent-1' }) }
    );
    expect(res.status).toBe(200);
    expect(mockGetConversationSummariesByAgentId).toHaveBeenCalledWith('agent-1', 100);
  });

  it('returns 500 when conversation-summary throws', async () => {
    mockGetConversationSummariesByAgentId.mockRejectedValue(new Error('Redis error'));
    const res = await GET(
      new NextRequest('http://localhost/api/agents/agent-1/leads'),
      { params: Promise.resolve({ agentId: 'agent-1' }) }
    );
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBeDefined();
  });
});
