import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
  generateConversationSummary,
  storeConversationSummary,
  getConversationSummaryBySessionId,
  type ConversationSummary,
} from '../../../lib/conversation-summary';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
}));

const mockSet = vi.fn();
const mockGet = vi.fn();

vi.mock('@/lib/redis', () => ({
  default: {
    set: (...args: unknown[]) => mockSet(...args),
    get: (...args: unknown[]) => mockGet(...args),
  },
}));

describe('conversation-summary core utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGenerateContent.mockResolvedValue({
      outputText: 'Summary text',
    });
  });

  it('generateConversationSummary returns default text for empty transcript', async () => {
    const summary = await generateConversationSummary([], 'api-key');
    expect(summary).toContain('No conversation occurred');
  });

  it('generateConversationSummary calls GoogleGenAI and returns summary', async () => {
    const summary = await generateConversationSummary(
      [
        { role: 'user' as const, content: 'Hi' },
        { role: 'assistant' as const, content: 'Hello' },
      ],
      'api-key',
      'agent-1',
      'website',
      { email: 'a@example.com' },
      ['callback initiated'],
    );
    expect(typeof summary).toBe('string');
    expect(summary.length).toBeGreaterThan(0);
  });

  it('generateConversationSummary returns fallback text on error', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('API error'));
    const summary = await generateConversationSummary(
      [{ role: 'user' as const, content: 'Hi' }],
      'api-key',
    );
    expect(summary).toContain('Conversation summary generation failed');
  });

  it('storeConversationSummary writes normalized keys to redis', async () => {
    const summary: ConversationSummary = {
      sessionId: ' sess-1 ',
      summary: '  Hello  ',
      timestamp: Date.now(),
      conversationType: 'website',
      phoneNumber: '+91 99999 00000',
      toPhoneNumber: ' +91 88888 00000 ',
      visitorId: 'visitor-1',
      agentId: ' agent-1 ',
      tenantId: ' tenant-1 ',
    };

    mockSet.mockResolvedValue(undefined);

    await storeConversationSummary(summary);

    const keys = mockSet.mock.calls.map((c) => c[0] as string);
    expect(keys.some((k) => k.includes('conversation:summary:phone:'))).toBe(true);
    expect(keys.some((k) => k.includes('conversation:summary:visitor:'))).toBe(true);
    expect(keys.some((k) => k.includes('conversation:summary:agent:'))).toBe(true);
  });

  it('storeConversationSummary throws when sessionId is missing', async () => {
    await expect(
      storeConversationSummary({
        sessionId: '',
        summary: 'x',
        timestamp: Date.now(),
        conversationType: 'website',
      } as any),
    ).rejects.toThrow('Session ID is required');
  });

  it('storeConversationSummary throws when summary is missing', async () => {
    await expect(
      storeConversationSummary({
        sessionId: 'sess-1',
        summary: '',
        timestamp: Date.now(),
        conversationType: 'website',
      } as any),
    ).rejects.toThrow('Summary is required');
  });

  it('getConversationSummaryBySessionId returns null when key not found', async () => {
    mockGet.mockResolvedValueOnce(null);
    const result = await getConversationSummaryBySessionId('missing');
    expect(result).toBeNull();
  });

  it('getConversationSummaryBySessionId parses JSON when found', async () => {
    mockGet.mockResolvedValueOnce(
      JSON.stringify({
        sessionId: 'sess-1',
        summary: 'Hello',
        timestamp: 1,
        conversationType: 'website',
      }),
    );
    const result = await getConversationSummaryBySessionId('sess-1');
    expect(result).toEqual(
      expect.objectContaining({
        sessionId: 'sess-1',
        summary: 'Hello',
      }),
    );
  });
});

