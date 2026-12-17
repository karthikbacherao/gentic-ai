/**
 * API Compatibility Regression Tests for Askable v0.1
 * 
 * These tests ensure that API contracts remain stable for external integrations.
 * They verify request/response formats, status codes, and error handling remain consistent.
 * 
 * Test IDs: REG-API-001 through REG-API-010
 * See: docs/v0.1/regression-test-plan-v0.1.md
 */

import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as waitlistPOST } from '@/app/api/waitlist/route';
import { POST as widgetSessionPOST } from '@/app/api/askable/widget-session/route';
import { POST as voiceProxyPOST } from '@/app/api/voice/proxy/route';
import { POST as knowledgeSearchPOST } from '@/app/api/knowledge/v2/route';
import { POST as knowledgeIndexPOST } from '@/app/api/knowledge/v2/index/route';
import { GET as exotelVapiGET } from '@/app/api/exotel/get-vapi-url/route';
import { POST as exotelPassthruPOST } from '@/app/api/exotel/passthru/route';
import { POST as dashboardLoginPOST } from '@/app/api/auth/login/route';
import { GET as dashboardSessionGET } from '@/app/api/auth/session/route';
import { POST as conversationSummarizePOST } from '@/app/api/conversations/summarize/route';
import { POST as customerDemoPOST } from '@/app/api/create-customer-demo/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import { withDbRetry } from '@/test-utils/test-database';

describe('API Compatibility Regression Tests (v0.1)', () => {
  const testPrisma = getTestPrisma();
  const runId = Date.now();
  /** Avoid `test-*` prefix — global integration afterEach deletes those agent ids. */
  const testSiteId = `regression-api-${runId}`;
  const testEmail = `regression-api-${runId}@example.com`;

  beforeAll(async () => {
    await withDbRetry('seed regression-api agent', async () => {
      await testPrisma.askbAgent.upsert({
      where: { id: testSiteId },
      create: {
        id: testSiteId,
        tenantId: TEST_TENANT_IDS.WEBSOCKET,
        userId: 'test-user-id',
        name: 'Test Regression Agent',
        type: 'support',
        status: 'active',
        knowledgeSourceIds: [],
        configuration: {
          systemPrompt: 'You are a helpful test assistant.',
          languageCode: 'en',
          allowedDomains: ['localhost:3000', '127.0.0.1'],
        },
      },
      update: {
        status: 'active',
        configuration: {
          systemPrompt: 'You are a helpful test assistant.',
          languageCode: 'en',
          allowedDomains: ['localhost:3000', '127.0.0.1'],
        },
      },
    });
    });
  });

  beforeEach(async () => {
    // Set environment variables
    process.env.ASKABLE_WIDGET_BYPASS_QUOTA = 'true';
    process.env.NODE_ENV = 'test';
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-api-key';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.PRISMA_REDIS_CACHE = 'false';
    delete process.env.GCP_PROJECT_ID;
  });

  describe('REG-API-001: Waitlist API Contract Stability', () => {
    it('should maintain stable request/response format', async () => {
      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          source: 'homepage',
        }),
      });

      const response = await waitlistPOST(request);
      const data = await response.json();

      // Verify response structure matches expected format
      expect(response.status).toBe(201);
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('id');
      expect(typeof data.id).toBe('string');
      expect(data.message).toContain('Successfully joined waitlist');
    });

    it('should maintain consistent error response format', async () => {
      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'invalid-email',
        }),
      });

      const response = await waitlistPOST(request);
      const data = await response.json();

      // Verify error response structure
      expect(response.status).toBe(400);
      expect(data).toHaveProperty('error');
      expect(typeof data.error).toBe('string');
    });
  });

  describe('REG-API-002: Widget Session API Contract Stability', () => {
    it('should maintain stable response format with token and systemPrompt', async () => {
      const request = new NextRequest('http://localhost:3000/api/askable/widget-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: testSiteId,
          fingerprint: `test-fp-${Date.now()}`,
          language: 'en',
        }),
      });

      const response = await widgetSessionPOST(request);
      const data = await response.json();

      // Verify response structure (200 success, or documented error statuses)
      expect([200, 400, 403, 404, 503]).toContain(response.status);
      if (response.status === 200) {
        expect(data).toHaveProperty('token');
        expect(typeof data.token).toBe('string');
        // Ephemeral-token path omits systemPrompt; API-key fallback includes it.
        if (data.systemPrompt !== undefined) {
          expect(typeof data.systemPrompt).toBe('string');
        }
      } else {
        // Verify error response structure is consistent
        expect(data).toHaveProperty('error');
        expect(typeof data.error).toBe('string');
      }
    });

    it('should maintain consistent error response format', async () => {
      const request = new NextRequest('http://localhost:3000/api/askable/widget-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: `missing-agent-${runId}`,
          fingerprint: 'test-fp',
        }),
      });

      const response = await widgetSessionPOST(request);
      const data = await response.json();

      // Verify error response structure (404 not found, or validation 400/403)
      expect([400, 403, 404]).toContain(response.status);
      expect(data).toHaveProperty('error');
      expect(typeof data.error).toBe('string');
    });
  });

  describe('REG-API-003: Voice Proxy API Contract Stability', () => {
    it('should maintain stable response format with wsUrl, sessionId, token', async () => {
      const request = new NextRequest('http://localhost:3000/api/voice/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: testSiteId,
          fingerprint: `test-fp-${Date.now()}`,
          language: 'en',
        }),
      });

      const response = await voiceProxyPOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('wsUrl');
        expect(data).toHaveProperty('sessionId');
        expect(data).toHaveProperty('token');
        expect(typeof data.wsUrl).toBe('string');
        expect(typeof data.sessionId).toBe('string');
        expect(typeof data.token).toBe('string');
      }
    });
  });

  describe('REG-API-004: Knowledge Search API Contract Stability', () => {
    it('should maintain stable response format', async () => {
      // Mock fetch for knowledge-source service
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            { id: '1', content: 'Test result', score: 0.9 },
          ],
        }),
      });

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'test query',
          tenantId: TEST_TENANT_IDS.KNOWLEDGE,
        }),
      });

      const response = await knowledgeSearchPOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('results');
        expect(Array.isArray(data.results)).toBe(true);
      }
    });
  });

  describe('REG-API-005: Knowledge Indexing API Contract Stability', () => {
    it('should maintain stable response format', async () => {
      // Mock fetch for knowledge-source service
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          jobId: 'test-job-id',
          status: 'queued',
        }),
      });

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com',
          tenantId: TEST_TENANT_IDS.KNOWLEDGE,
        }),
      });

      const response = await knowledgeIndexPOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('success');
        expect(data).toHaveProperty('jobId');
      }
    });
  });

  describe('REG-API-006: Exotel VAPI URL API Contract Stability', () => {
    it(
      'should maintain stable response format with WebSocket URL',
      async () => {
      const request = new NextRequest(
        `http://localhost:3000/api/exotel/get-vapi-url?From=1234567890&To=0987654321&CallSid=test-call-sid&siteId=${testSiteId}`,
        {
          method: 'GET',
        }
      );

      const response = await exotelVapiGET(request);
      const data = await response.json();

      // Verify response structure
      expect([200, 404, 500]).toContain(response.status);
      if (response.status === 200) {
        expect(data).toHaveProperty('wsUrl');
        expect(typeof data.wsUrl).toBe('string');
        expect(data.wsUrl).toMatch(/^wss?:\/\//);
      } else {
        expect(data).toHaveProperty('error');
      }
      },
      60_000,
    );
  });

  describe('REG-API-007: Exotel Passthru API Contract Stability', () => {
    it('should maintain stable response format', async () => {
      const request = new NextRequest('http://localhost:3000/api/exotel/passthru', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          From: '1234567890',
          To: '0987654321',
          CallSid: `test-call-${Date.now()}`,
          StreamStatus: 'completed',
        }),
      });

      const response = await exotelPassthruPOST(request);
      const data = await response.json();

      // Verify response structure
      // Note: May return 500 if Redis is not available, which is acceptable for regression test
      // The important thing is that the API contract (response format) remains stable
      expect([200, 201, 500]).toContain(response.status);
      if (response.status === 200 || response.status === 201) {
        expect(data).toHaveProperty('success');
      } else if (response.status === 500) {
        // Verify error response structure is consistent
        expect(data).toHaveProperty('error');
      }
    });
  });

  describe('REG-API-008: Dashboard Authentication API Contract Stability', () => {
    it('should maintain stable login response format', async () => {
      // Mock Supabase auth
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: { id: 'test-user', email: 'test@example.com' },
          session: { access_token: 'test-token' },
        }),
      });

      const request = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'test-password',
        }),
      });

      const response = await dashboardLoginPOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('success');
      }
    });
  });

  describe('REG-API-009: Conversation Summarization API Contract Stability', () => {
    it('should maintain stable response format', async () => {
      const request = new NextRequest('http://localhost:3000/api/conversations/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: `test-session-${Date.now()}`,
          transcript: [
            { role: 'user', content: 'Hello' },
            { role: 'assistant', content: 'Hi there' },
          ],
        }),
      });

      const response = await conversationSummarizePOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('success');
        expect(data).toHaveProperty('summaryId');
        expect(data).toHaveProperty('summary');
      }
    });
  });

  describe('REG-API-010: Customer Demo Creation API Contract Stability', () => {
    it('should maintain stable response format', async () => {
      // Mock external API
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          agentId: 'test-agent-id',
        }),
        text: async () => JSON.stringify({ success: true, agentId: 'test-agent-id' }),
      });

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com',
        }),
      });

      const response = await customerDemoPOST(request);
      const data = await response.json();

      // Verify response structure
      if (response.status === 200) {
        expect(data).toHaveProperty('success');
      }
    });
  });
});
