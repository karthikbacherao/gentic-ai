/**
 * Integration tests for POST /api/exotel/trigger-call-summary
 *
 * Ensures call summary is triggered via HTTP so it is not tied to WebSocket
 * lifecycle (fix for intermittent summary/email failure when socket closes first).
 * Covers all validation branches, success path, and error paths in the route.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/exotel/trigger-call-summary/route';

const mockGenerateContent = vi.fn();
vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
}));

const { mockGenerateAndStoreCallSummary } = vi.hoisted(() => ({
  mockGenerateAndStoreCallSummary: vi.fn(),
}));
vi.mock('@/lib/call-summary', () => ({
  generateAndStoreCallSummary: mockGenerateAndStoreCallSummary,
}));

const validPayload = {
  sessionId: 'test-session-trigger',
  phoneNumber: '+919876543210',
  toPhoneNumber: '+911234567890',
  transcript: [
    { role: 'user' as const, content: 'Hello' },
    { role: 'assistant' as const, content: 'Hi, how can I help?' },
  ],
  apiKey: 'test-api-key',
  duration: 60000,
  agentId: 'test-agent',
};

function request(body: object) {
  return new NextRequest('http://localhost:3000/api/exotel/trigger-call-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/exotel/trigger-call-summary', () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
    mockGenerateContent.mockResolvedValue({
      outputText: 'Call summary: user said hello, agent offered help.',
    });
    mockGenerateAndStoreCallSummary.mockReset();
    mockGenerateAndStoreCallSummary.mockResolvedValue({
      sessionId: validPayload.sessionId,
      phoneNumber: validPayload.phoneNumber,
      toPhoneNumber: validPayload.toPhoneNumber,
      summary: 'Test call summary.',
      callDuration: validPayload.duration,
      timestamp: Date.now(),
      agentId: validPayload.agentId,
    });
  });

  describe('validation (400)', () => {
    it('returns 400 when sessionId is missing', async () => {
      const res = await POST(request({ ...validPayload, sessionId: undefined }));
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/sessionId/);
    });

    it('returns 400 when phoneNumber is missing', async () => {
      const res = await POST(request({ ...validPayload, phoneNumber: undefined }));
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/phoneNumber|required/);
    });

    it('returns 400 when apiKey is missing', async () => {
      const res = await POST(request({ ...validPayload, apiKey: undefined }));
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/apiKey|required/);
    });

    it('returns 400 when transcript is empty', async () => {
      const res = await POST(request({ ...validPayload, transcript: [] }));
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/transcript/);
    });

    it('returns 400 when transcript is not an array', async () => {
      const res = await POST(request({ ...validPayload, transcript: 'not-array' }));
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/transcript/);
    });

    it('returns 400 when transcript message has invalid format (missing role)', async () => {
      const res = await POST(
        request({
          ...validPayload,
          transcript: [{ content: 'hello' }],
        })
      );
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/role|content|transcript/);
    });

    it('returns 400 when transcript message has invalid format (missing content)', async () => {
      const res = await POST(
        request({
          ...validPayload,
          transcript: [{ role: 'user' }],
        })
      );
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toMatch(/role|content|transcript/);
    });
  });

  describe('success (200)', () => {
    it('returns 200 and success for valid payload', async () => {
      const res = await POST(request(validPayload));
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.sessionId).toBe(validPayload.sessionId);
      expect(data.message).toMatch(/generated and stored/);
    });

    it('passes collectedData to generateAndStoreCallSummary when provided', async () => {
      const payloadWithData = {
        ...validPayload,
        collectedData: { name: 'Jane', email: 'jane@example.com', phone: '+919876543210' },
      };
      const res = await POST(request(payloadWithData));
      expect(res.status).toBe(200);
      expect(mockGenerateAndStoreCallSummary).toHaveBeenCalledWith(
        payloadWithData.sessionId,
        payloadWithData.phoneNumber,
        payloadWithData.transcript,
        payloadWithData.apiKey,
        payloadWithData.duration,
        payloadWithData.agentId,
        payloadWithData.toPhoneNumber,
        payloadWithData.collectedData,
        undefined // actionsTaken (optional)
      );
    });
  });

  describe('errors (500)', () => {
    it('returns 500 when generateAndStoreCallSummary returns null', async () => {
      mockGenerateAndStoreCallSummary.mockResolvedValueOnce(null);

      const res = await POST(request(validPayload));
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.error).toMatch(/Failed to generate|call summary/);
    });

    it('returns 500 when generateAndStoreCallSummary throws', async () => {
      mockGenerateAndStoreCallSummary.mockRejectedValueOnce(new Error('AI service down'));

      const res = await POST(request(validPayload));
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.error).toMatch(/Internal server error|AI service down/);
    });

    it('returns 500 when generateAndStoreCallSummary throws non-Error', async () => {
      mockGenerateAndStoreCallSummary.mockRejectedValueOnce('string error');

      const res = await POST(request(validPayload));
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.error).toMatch(/Internal server error/);
      expect(data.message).toBe('Unknown error');
    });
  });
});
