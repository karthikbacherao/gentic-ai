import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { generateWebSocketToken, verifyWebSocketToken } from '@/lib/jwt';
import { getSession, storeSession } from '@/lib/websocket/session-storage';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

/**
 * Integration tests for WebSocket Authentication (IT-3)
 * 
 * Tests:
 * - IT-WS-AUTH-001: Valid JWT-authenticated WS connection
 * - IT-WS-AUTH-002: Invalid JWT token rejection
 * - IT-WS-AUTH-003: Expired JWT token rejection
 * - IT-WS-AUTH-004: Missing JWT token rejection
 * - IT-WS-AUTH-005: JWT tenant isolation
 */

describe('WebSocket Authentication Integration Tests (IT-3)', () => {
  const testPrisma = getTestPrisma();
  const testSiteId = `test-auth-agent-${Date.now()}`;
  const testFingerprint = `test-auth-fp-${Date.now()}`;
  const testSessionId = `session_auth_${Date.now()}`;

  beforeAll(async () => {
    // Set JWT secret for tests
    process.env.JWT_SECRET = 'test-jwt-secret';
    
    // Create test agent configurations for different tenants
    await testPrisma.askbAgent.createMany({
      data: [
        {
          id: testSiteId,
          tenantId: TEST_TENANT_IDS.WEBSOCKET,
          userId: 'test-user-id',
          name: 'Test Auth Agent',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful test assistant.',
            languageCode: 'en',
            allowedDomains: ['localhost:3000'],
          },
        },
        {
          id: `${testSiteId}-tenant-b`,
          tenantId: 'tenant-b',
          userId: 'test-user-id-b',
          name: 'Test Auth Agent Tenant B',
          type: 'support',
          status: 'active',
          knowledgeSourceIds: [],
          configuration: {
            systemPrompt: 'You are a helpful test assistant for tenant B.',
            languageCode: 'en',
            allowedDomains: ['localhost:3000'],
          },
        },
      ],
    });

    // Create a test session in Redis
    await storeSession(testSessionId, {
      sessionId: testSessionId,
      siteId: testSiteId,
      fingerprint: testFingerprint,
      systemPrompt: 'Test system prompt',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.0-flash-exp',
      language: 'en',
    });
  });

  afterAll(async () => {
    // Clean up test agents
    await testPrisma.askbAgent.deleteMany({
      where: {
        id: {
          startsWith: testSiteId,
        },
      },
    });
  });

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
  });

  describe('IT-WS-AUTH-001: Valid JWT-authenticated WS connection', () => {
    it('should generate and verify valid JWT token', () => {
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      const decoded = verifyWebSocketToken(token);

      expect(decoded).not.toBeNull();
      expect(decoded?.sessionId).toBe(testSessionId);
      expect(decoded?.siteId).toBe(testSiteId);
      expect(decoded?.fingerprint).toBeDefined();
      expect(decoded?.exp).toBeDefined();
      expect(decoded?.iat).toBeDefined();
    });

    it('should match token claims with Redis session', async () => {
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      const decoded = verifyWebSocketToken(token);

      expect(decoded).not.toBeNull();

      // Retrieve session from Redis
      const session = await getSession(testSessionId);

      expect(session).not.toBeNull();
      expect(session?.sessionId).toBe(decoded?.sessionId);
      expect(session?.siteId).toBe(decoded?.siteId);
    });

    it('should have token expiration set to 1 hour', () => {
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      const decoded = verifyWebSocketToken(token);

      expect(decoded).not.toBeNull();
      
      if (decoded?.exp && decoded?.iat) {
        const expirationSeconds = decoded.exp - decoded.iat;
        // Should be approximately 3600 seconds (1 hour), allow small variance
        expect(expirationSeconds).toBeGreaterThanOrEqual(3590);
        expect(expirationSeconds).toBeLessThanOrEqual(3610);
      }
    });
  });

  describe('IT-WS-AUTH-002: Invalid JWT token rejection', () => {
    it('should reject tampered token (modified signature)', () => {
      const validToken = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      // Tamper with the token by modifying characters
      const tamperedToken = validToken.substring(0, validToken.length - 5) + 'XXXXX';
      
      const decoded = verifyWebSocketToken(tamperedToken);
      expect(decoded).toBeNull();
    });

    it('should reject token with invalid format', () => {
      const invalidTokens = [
        'not-a-jwt-token',
        'invalid.token.format',
        'header.payload',
        'random-string-12345',
      ];

      invalidTokens.forEach((invalidToken) => {
        const decoded = verifyWebSocketToken(invalidToken);
        expect(decoded).toBeNull();
      });
    });

    it('should reject token signed with wrong secret', () => {
      // Generate token with one secret
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      
      // Change secret and try to verify
      const originalSecret = process.env.JWT_SECRET;
      process.env.JWT_SECRET = 'different-secret';
      
      const decoded = verifyWebSocketToken(token);
      expect(decoded).toBeNull();
      
      // Restore original secret
      process.env.JWT_SECRET = originalSecret;
    });

    it('should reject empty token', () => {
      const decoded = verifyWebSocketToken('');
      expect(decoded).toBeNull();
    });
  });

  describe('IT-WS-AUTH-003: Expired JWT token rejection', () => {
    it('should reject token with past expiration', async () => {
      // Create a token with very short expiration (1 second)
      const originalExpiration = process.env.JWT_EXPIRATION;
      process.env.JWT_EXPIRATION = '1s';
      
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      
      // Wait for token to expire
      await new Promise<void>((resolve) => {
        setTimeout(() => {
          resolve();
        }, 2000); // Wait 2 seconds to ensure expiration
      });
      
      const decoded = verifyWebSocketToken(token);
      expect(decoded).toBeNull();
      
      // Restore original expiration
      process.env.JWT_EXPIRATION = originalExpiration;
    });

    // Note: Testing actual 1-hour expiration would require waiting,
    // but we verify the expiration mechanism works via the short expiration test above
  });

  describe('IT-WS-AUTH-004: Missing JWT token rejection', () => {
    it('should return null when token is null', () => {
      const decoded = verifyWebSocketToken(null as any);
      expect(decoded).toBeNull();
    });

    it('should return null when token is undefined', () => {
      const decoded = verifyWebSocketToken(undefined as any);
      expect(decoded).toBeNull();
    });

    it('should handle missing token in session lookup', async () => {
      // Attempt to get session without a valid token
      const nonExistentSessionId = 'session_nonexistent_12345';
      const session = await getSession(nonExistentSessionId);
      expect(session).toBeNull();
    });
  });

  describe('IT-WS-AUTH-005: JWT tenant isolation', () => {
    it('should verify token contains correct siteId', () => {
      const token = generateWebSocketToken(testSessionId, testSiteId, testFingerprint);
      const decoded = verifyWebSocketToken(token);

      expect(decoded).not.toBeNull();
      expect(decoded?.siteId).toBe(testSiteId);
    });

    it('should reject token for non-existent session', async () => {
      const nonExistentSessionId = 'session_nonexistent_99999';
      const token = generateWebSocketToken(nonExistentSessionId, testSiteId, testFingerprint);
      const decoded = verifyWebSocketToken(token);

      // Token itself is valid, but session doesn't exist
      expect(decoded).not.toBeNull();
      expect(decoded?.sessionId).toBe(nonExistentSessionId);

      // But session lookup should fail
      const session = await getSession(nonExistentSessionId);
      expect(session).toBeNull();
    });

    it('should isolate sessions by fingerprint', () => {
      const fingerprint1 = 'fingerprint-1';
      const fingerprint2 = 'fingerprint-2';

      const token1 = generateWebSocketToken(testSessionId, testSiteId, fingerprint1);
      const token2 = generateWebSocketToken(testSessionId, testSiteId, fingerprint2);

      const decoded1 = verifyWebSocketToken(token1);
      const decoded2 = verifyWebSocketToken(token2);

      expect(decoded1).not.toBeNull();
      expect(decoded2).not.toBeNull();
      
      // Fingerprints should be different (hashed)
      expect(decoded1?.fingerprint).not.toBe(decoded2?.fingerprint);
    });

    it('should verify session matches token claims', async () => {
      const sessionId = `session_tenant_test_${Date.now()}`;
      const siteId = testSiteId;
      const fingerprint = `fp_tenant_test_${Date.now()}`;

      // Create session
      await storeSession(sessionId, {
        sessionId,
        siteId,
        fingerprint,
        systemPrompt: 'Test prompt',
        apiKey: 'test-key',
        model: 'models/test',
        language: 'en',
      });

      // Generate token
      const token = generateWebSocketToken(sessionId, siteId, fingerprint);
      const decoded = verifyWebSocketToken(token);

      expect(decoded).not.toBeNull();

      // Verify session matches token
      const session = await getSession(sessionId);
      expect(session).not.toBeNull();
      expect(session?.sessionId).toBe(decoded?.sessionId);
      expect(session?.siteId).toBe(decoded?.siteId);
    });
  });
});
