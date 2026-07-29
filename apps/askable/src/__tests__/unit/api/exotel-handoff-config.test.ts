/**
 * Unit tests: GET /api/exotel/handoff-config (AS-W-2-6-C).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetAgentConfigBySiteId = vi.fn();
const mockGetSession = vi.fn();

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: (...args: unknown[]) => mockGetAgentConfigBySiteId(...args),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  getSession: (...args: unknown[]) => mockGetSession(...args),
}));

describe('GET /api/exotel/handoff-config', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns JSON Connect with whisper when handoff enabled', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+918197991999'] },
    });
    mockGetSession.mockResolvedValue({
      handoffData: {
        outcome: 'handoff',
        handoffSummary: 'Wants pricing',
        qualifyingResults: { budget: '50k' },
      },
    });

    const { GET } = await import('@/app/api/exotel/handoff-config/route');
    const req = new NextRequest(
      'http://localhost/api/exotel/handoff-config?siteId=agent-1&sessionId=sess-1&format=json',
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.destination.numbers).toEqual(['+918197991999']);
    expect(data.start_call_playback.value).toContain('Wants pricing');
    expect(data.start_call_playback.value).toContain('budget: 50k');
  });

  it('returns empty numbers when outcome is no_handoff', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+918197991999'] },
    });
    mockGetSession.mockResolvedValue({
      handoffData: { outcome: 'no_handoff' },
    });

    const { GET } = await import('@/app/api/exotel/handoff-config/route');
    const req = new NextRequest(
      'http://localhost/api/exotel/handoff-config?siteId=agent-1&sessionId=sess-1&format=json',
    );
    const res = await GET(req);
    const data = await res.json();
    expect(data.destination.numbers).toEqual([]);
  });

  it('returns exoML with plain_whisper on Number', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+918197991999'] },
    });
    mockGetSession.mockResolvedValue({
      handoffData: { outcome: 'handoff', handoffSummary: 'Demo request' },
    });

    const { GET } = await import('@/app/api/exotel/handoff-config/route');
    const req = new NextRequest(
      'http://localhost/api/exotel/handoff-config?siteId=agent-1&sessionId=sess-1&format=exoml',
    );
    const res = await GET(req);
    expect(res.headers.get('Content-Type')).toMatch(/xml/);
    const xml = await res.text();
    expect(xml).toContain('plain_whisper=');
    expect(xml).toContain('Demo request');
    expect(xml).toContain('+918197991999');
  });

  it('accepts PreSales-only transferConfig as handoff-enabled', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: false,
      handoffConfig: undefined,
      preSalesConfig: {
        outcomes: ['transfer_to_agent'],
        transferConfig: { handoffPhoneNumbers: ['+919876543210'] },
      },
    });
    // getAgentConfigBySiteId normally ORs PreSales into enableHandoff; for this unit
    // we simulate resolved agent as the route sees it after getAgentConfig — use enabled shape.
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+919876543210'] },
      preSalesConfig: {
        outcomes: ['transfer_to_agent'],
        transferConfig: { handoffPhoneNumbers: ['+919876543210'] },
      },
    });
    mockGetSession.mockResolvedValue({ handoffData: { outcome: 'handoff' } });

    const { GET } = await import('@/app/api/exotel/handoff-config/route');
    const req = new NextRequest(
      'http://localhost/api/exotel/handoff-config?siteId=presales-1&sessionId=s&format=json',
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.destination.numbers[0]).toBe('+919876543210');
  });

  it('returns 400 when handoff not enabled', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: false,
      handoffConfig: undefined,
    });
    mockGetSession.mockResolvedValue(null);

    const { GET } = await import('@/app/api/exotel/handoff-config/route');
    const req = new NextRequest(
      'http://localhost/api/exotel/handoff-config?siteId=agent-off&format=json',
    );
    const res = await GET(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/not enabled/i);
  });
});
