/**
 * Unit tests: Twilio TwiML routes for AS-W-2-6-C handoff.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetAgentConfigBySiteId = vi.fn();
const mockGetSession = vi.fn();

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: (...args: unknown[]) => mockGetAgentConfigBySiteId(...args),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  getSession: (...args: unknown[]) => mockGetSession(...args),
}));

vi.mock('@/lib/handoff/public-base-url', () => ({
  getAskablePublicBaseUrl: () => 'https://askable.gentic.in',
}));

describe('GET /api/twilio/sales-callback-twiml', () => {
  const prevFrom = process.env.TWILIO_FROM_NUMBER;

  beforeEach(() => {
    process.env.TWILIO_FROM_NUMBER = '+15551234567';
  });

  afterEach(() => {
    if (prevFrom !== undefined) process.env.TWILIO_FROM_NUMBER = prevFrom;
    else delete process.env.TWILIO_FROM_NUMBER;
  });

  it('returns Dial TwiML with whisper and customer number', async () => {
    const { GET } = await import('@/app/api/twilio/sales-callback-twiml/route');
    const req = new NextRequest(
      'http://localhost/api/twilio/sales-callback-twiml?customer=%2B917259683557&whisper=Hello%20lead&name=Karthik',
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toMatch(/xml/);
    const xml = await res.text();
    expect(xml).toContain('<Say');
    expect(xml).toContain('Hello lead');
    expect(xml).toContain('<Dial callerId="+15551234567">');
    expect(xml).toContain('<Number>+917259683557</Number>');
  });

  it('returns Hangup when customer is missing', async () => {
    const { GET } = await import('@/app/api/twilio/sales-callback-twiml/route');
    const req = new NextRequest('http://localhost/api/twilio/sales-callback-twiml');
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('<Hangup');
    expect(xml).toContain('missing');
  });
});

describe('GET /api/twilio/handoff-twiml', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.TWILIO_FROM_NUMBER = '+15551234567';
  });

  it('dials handoff number with whisper URL when outcome is handoff', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+918197991999'], telephonyProvider: 'twilio' },
      preSalesConfig: undefined,
    });
    mockGetSession.mockResolvedValue({
      handoffData: { outcome: 'handoff', handoffSummary: 'Wants demo' },
    });

    const { GET } = await import('@/app/api/twilio/handoff-twiml/route');
    const req = new NextRequest(
      'http://localhost/api/twilio/handoff-twiml?siteId=askable-homepage&sessionId=sess-1',
    );
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('<Dial');
    expect(xml).toContain('+918197991999');
    expect(xml).toContain('/api/twilio/whisper-twiml');
    expect(xml).toContain('sessionId=sess-1');
  });

  it('returns Hangup when outcome is no_handoff', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: true,
      handoffConfig: { handoffPhoneNumbers: ['+918197991999'] },
    });
    mockGetSession.mockResolvedValue({
      handoffData: { outcome: 'no_handoff' },
    });

    const { GET } = await import('@/app/api/twilio/handoff-twiml/route');
    const req = new NextRequest(
      'http://localhost/api/twilio/handoff-twiml?siteId=askable-homepage&sessionId=sess-2',
    );
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('<Hangup');
    expect(xml).not.toContain('<Dial');
  });

  it('returns Hangup when handoff not enabled', async () => {
    mockGetAgentConfigBySiteId.mockResolvedValue({
      enableHandoff: false,
      handoffConfig: undefined,
    });
    mockGetSession.mockResolvedValue(null);

    const { GET } = await import('@/app/api/twilio/handoff-twiml/route');
    const req = new NextRequest('http://localhost/api/twilio/handoff-twiml?siteId=agent-x');
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('<Hangup');
  });
});

describe('GET /api/twilio/whisper-twiml', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds Say from session handoffSummary and qualifyingResults', async () => {
    mockGetSession.mockResolvedValue({
      handoffData: {
        handoffSummary: 'Budget discussion',
        qualifyingResults: { budget: '10k', timeline: 'asap' },
      },
    });

    const { GET } = await import('@/app/api/twilio/whisper-twiml/route');
    const req = new NextRequest(
      'http://localhost/api/twilio/whisper-twiml?sessionId=sess-3&siteId=askable-homepage',
    );
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('<Say');
    expect(xml).toContain('Budget discussion');
    expect(xml).toContain('budget: 10k');
  });

  it('uses default whisper when no session', async () => {
    mockGetSession.mockResolvedValue(null);
    const { GET } = await import('@/app/api/twilio/whisper-twiml/route');
    const req = new NextRequest('http://localhost/api/twilio/whisper-twiml');
    const res = await GET(req);
    const xml = await res.text();
    expect(xml).toContain('Incoming transfer from the Askable voice agent');
  });
});
