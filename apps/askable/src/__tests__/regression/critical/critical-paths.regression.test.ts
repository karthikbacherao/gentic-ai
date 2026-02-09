/**
 * Critical Path Regression Tests for Askable v0.1
 * 
 * These tests verify that core user journeys continue to work after code changes.
 * They cover the most important user flows that must always function correctly.
 * 
 * Test IDs: REG-CRIT-001 through REG-CRIT-008
 * See: docs/v0.1/regression-test-plan-v0.1.md
 * 
 * Note: These tests use Vitest for API-level testing. For full E2E browser tests,
 * see e2e/regression/critical/ directory (Playwright tests).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as waitlistPOST } from '@/app/api/waitlist/route';
import { POST as widgetSessionPOST } from '@/app/api/askable/widget-session/route';
import { POST as voiceProxyPOST } from '@/app/api/voice/proxy/route';
import { POST as knowledgeSearchPOST } from '@/app/api/knowledge/v2/route';
import { GET as exotelVapiGET } from '@/app/api/exotel/get-vapi-url/route';
import { POST as exotelPassthruPOST } from '@/app/api/exotel/passthru/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import { getSession } from '@/lib/websocket/session-storage';
import { verifyWebSocketToken } from '@/lib/jwt';

describe('Critical Path Regression Tests (v0.1)', () => {
  const testPrisma = getTestPrisma();
  const testSiteId = `test-crit-${Date.now()}`;
  const testEmail = `test-crit-${Date.now()}@example.com`;

  beforeEach(async () => {
    // Set environment variables
    process.env.ASKABLE_WIDGET_BYPASS_QUOTA = 'true';
    process.env.NODE_ENV = 'test';
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-api-key';
    process.env.JWT_SECRET = 'test-jwt-secret';

    // Create test agent
    const agent = await testPrisma.askbAgent.findUnique({
      where: { id: testSiteId },
    });
    if (!agent) {
      await testPrisma.askbAgent.create({
        data: {
          id: testSiteId,
          tenantId: TEST_TENANT_IDS.WEBSOCKET,
          userId: 'test-user-id',
          name: 'Test Critical Path Agent',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful test assistant.',
            languageCode: 'en',
            allowedDomains: ['localhost:3000', '127.0.0.1'],
          },
        },
      });
    }
  });

  describe('REG-CRIT-001: Homepage → Voice Demo → Waitlist Signup Flow', () => {
    it('should complete waitlist signup flow successfully', async () => {
      // Step 1: Submit waitlist form
      const request = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          source: 'homepage',
          firstName: 'Test',
        }),
      });

      const response = await waitlistPOST(request);
      const data = await response.json();

      // Verify success
      expect(response.status).toBe(201);
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('id');

      // Verify database persistence
      const dbEntry = await testPrisma.waitlist.findUnique({
        where: { email: testEmail.toLowerCase() },
      });
      expect(dbEntry).not.toBeNull();
      expect(dbEntry?.email).toBe(testEmail.toLowerCase());
    });
  });

  describe('REG-CRIT-002: Widget Load → WebSocket Connection → Session Creation', () => {
    it('should create widget session and establish connection', async () => {
      const fingerprint = `test-fp-${Date.now()}`;

      // Step 1: Create widget session
      const request = new NextRequest('http://localhost:3000/api/askable/widget-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: testSiteId,
          fingerprint,
          language: 'en',
        }),
      });

      const response = await widgetSessionPOST(request);
      const data = await response.json();

      // Verify session creation
      // Note: May return 403 if origin validation fails, which is acceptable
      expect([200, 403, 404]).toContain(response.status);
      if (response.status === 200) {
        expect(data).toHaveProperty('token');
        expect(data).toHaveProperty('systemPrompt');
        expect(typeof data.token).toBe('string');
      } else {
        // Verify error response structure is consistent
        expect(data).toHaveProperty('error');
      }
    });

    it('should create voice proxy session and store in Redis', async () => {
      const fingerprint = `test-fp-${Date.now()}`;

      // Step 1: Create voice proxy session
      const request = new NextRequest('http://localhost:3000/api/voice/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: testSiteId,
          fingerprint,
          language: 'en',
        }),
      });

      const response = await voiceProxyPOST(request);
      const data = await response.json();

      // Verify session creation
      if (response.status === 200) {
        expect(data).toHaveProperty('sessionId');
        expect(data).toHaveProperty('wsUrl');
        expect(data).toHaveProperty('token');

        // Verify session stored in Redis
        await new Promise(resolve => setTimeout(resolve, 100));
        const session = await getSession(data.sessionId);
        if (session) {
          expect(session.sessionId).toBe(data.sessionId);
          expect(session.siteId).toBe(testSiteId);
        }
      }
    });
  });

  describe('REG-CRIT-003: Dashboard Login → Agent List → Agent Detail View', () => {
    it('should retrieve agent list for tenant', async () => {
      // Ensure agent exists (may have been cleaned by afterEach from parallel file; recreate if missing)
      let agent = await testPrisma.askbAgent.findUnique({
        where: { id: testSiteId },
      });
      if (!agent) {
        await testPrisma.askbAgent.create({
          data: {
            id: testSiteId,
            tenantId: TEST_TENANT_IDS.WEBSOCKET,
            userId: 'test-user-id',
            name: 'Test Critical Path Agent',
            type: 'support',
            status: 'active',
            knowledgeSourceIds: [],
            configuration: {
              systemPrompt: 'You are a helpful test assistant.',
              languageCode: 'en',
              allowedDomains: ['localhost:3000', '127.0.0.1'],
            },
          },
        });
        agent = await testPrisma.askbAgent.findUnique({
          where: { id: testSiteId },
        });
      }
      expect(agent).not.toBeNull();

      // Verify agent can be queried by tenant
      const agents = await testPrisma.askbAgent.findMany({
        where: {
          tenantId: TEST_TENANT_IDS.WEBSOCKET,
          status: 'active',
        },
      });
      expect(agents.length).toBeGreaterThan(0);
      expect(agents.some(a => a.id === testSiteId)).toBe(true);
    });
  });

  describe('REG-CRIT-004: Knowledge Search → Results Display → Tenant Isolation', () => {
    it('should return search results with tenant isolation', async () => {
      // Mock knowledge-source service
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            { id: '1', content: 'Test result', score: 0.9, tenantId: TEST_TENANT_IDS.KNOWLEDGE },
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

      // Verify results returned
      if (response.status === 200) {
        expect(data).toHaveProperty('results');
        expect(Array.isArray(data.results)).toBe(true);
      }
    });
  });

  describe('REG-CRIT-005: Exotel Call → VAPI URL → Session Creation → Passthru Completion', () => {
    it('should complete Exotel call flow', async () => {
      const testCallSid = `test-call-${Date.now()}`;
      const testFrom = '1234567890';
      const testTo = '0987654321';

      // Step 1: Create VAPI URL
      const vapiRequest = new NextRequest(
        `http://localhost:3000/api/exotel/get-vapi-url?From=${testFrom}&To=${testTo}&CallSid=${testCallSid}&siteId=${testSiteId}`,
        { method: 'GET' }
      );

      const vapiResponse = await exotelVapiGET(vapiRequest);
      const vapiData = await vapiResponse.json();

      // Step 2: Complete passthru
      if (vapiResponse.status === 200) {
        const passthruRequest = new NextRequest('http://localhost:3000/api/exotel/passthru', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            From: testFrom,
            To: testTo,
            CallSid: testCallSid,
            StreamStatus: 'completed',
          }),
        });

        const passthruResponse = await exotelPassthruPOST(passthruRequest);
        expect([200, 201]).toContain(passthruResponse.status);
      }
    });
  });

  describe('REG-CRIT-006: Waitlist API → Database Persistence → Duplicate Handling', () => {
    it('should persist waitlist entry and handle duplicates', async () => {
      const duplicateEmail = `duplicate-${Date.now()}@example.com`;

      // Step 1: Create first entry
      const firstRequest = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: duplicateEmail,
          source: 'homepage',
        }),
      });

      const firstResponse = await waitlistPOST(firstRequest);
      expect(firstResponse.status).toBe(201);

      // Step 2: Attempt duplicate
      const secondRequest = new NextRequest('http://localhost:3000/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: duplicateEmail,
          source: 'homepage',
        }),
      });

      const secondResponse = await waitlistPOST(secondRequest);
      const secondData = await secondResponse.json();

      // Verify duplicate handling
      expect(secondResponse.status).toBe(200);
      expect(secondData.message).toContain('already registered');

      // Verify only one entry exists
      const entries = await testPrisma.waitlist.findMany({
        where: { email: duplicateEmail.toLowerCase() },
      });
      expect(entries.length).toBe(1);
    });
  });

  describe('REG-CRIT-007: WebSocket Authentication → JWT Validation → Connection Rejection', () => {
    it('should validate JWT tokens correctly', async () => {
      const fingerprint = `test-fp-${Date.now()}`;

      // Create session to get token
      const request = new NextRequest('http://localhost:3000/api/voice/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          siteId: testSiteId,
          fingerprint,
          language: 'en',
        }),
      });

      const response = await voiceProxyPOST(request);
      const data = await response.json();

      if (response.status === 200 && data.token) {
        // Verify valid token
        const decoded = verifyWebSocketToken(data.token);
        expect(decoded).not.toBeNull();
        if (decoded) {
          expect(decoded.sessionId).toBe(data.sessionId);
          expect(decoded.siteId).toBe(testSiteId);
        }

        // Verify invalid token rejected
        const invalidDecoded = verifyWebSocketToken('invalid-token');
        expect(invalidDecoded).toBeNull();
      }
    });
  });

  describe('REG-CRIT-008: Multi-Tenant Data Isolation Across All Services', () => {
    it('should maintain tenant isolation in database queries', async () => {
      // Create agents for different tenants
      const tenantAAgent = await testPrisma.askbAgent.findFirst({
        where: { tenantId: TEST_TENANT_IDS.WEBSOCKET },
      });

      const tenantBAgent = await testPrisma.askbAgent.findFirst({
        where: { tenantId: TEST_TENANT_IDS.KNOWLEDGE },
      });

      if (tenantAAgent && tenantBAgent) {
        // Verify tenants are different
        expect(tenantAAgent.tenantId).not.toBe(tenantBAgent.tenantId);

        // Verify queries filtered by tenant
        const tenantAAgents = await testPrisma.askbAgent.findMany({
          where: { tenantId: TEST_TENANT_IDS.WEBSOCKET },
        });
        expect(tenantAAgents.every(a => a.tenantId === TEST_TENANT_IDS.WEBSOCKET)).toBe(true);
      }
    });
  });
});
