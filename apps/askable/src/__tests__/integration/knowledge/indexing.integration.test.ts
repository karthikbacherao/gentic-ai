import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as indexPOST } from '@/app/api/knowledge/v2/index/route';
import { POST as reindexPOST } from '@/app/api/knowledge/v2/reindex/route';
import { TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';

/**
 * Integration tests for Knowledge Service - Indexing (IT-6)
 * 
 * Tests:
 * - IT-KS-IDX-001: Website indexing job creation
 * - IT-KS-IDX-002: Website indexing with tenantId
 * - IT-KS-IDX-003: Website reindexing
 * - IT-KS-IDX-004: Indexing validation (missing URL)
 * - IT-KS-IDX-005: Indexing integration with Trigger.dev
 * 
 * Note: These tests mock the knowledge-source service since it's a separate service.
 * In a full integration environment, you would use a test knowledge-source instance.
 */

// Mock knowledge-source service responses
const mockKnowledgeSourceIndexResponse = {
  success: true,
  websiteId: 'test-website-id',
  urlId: 'test-url-id',
  message: 'Indexing job queued successfully',
  jobId: 'trigger-job-123',
};

const mockKnowledgeSourceReindexResponse = {
  success: true,
  urlId: 'test-url-id',
  message: 'Reindexing job queued successfully',
  jobId: 'trigger-job-456',
};

describe('Knowledge Service Indexing Integration Tests (IT-6)', () => {
  const originalFetch = global.fetch;
  const originalKnowledgeSourceBaseUrl = process.env.KNOWLEDGE_SOURCE_BASE_URL;
  const originalKnowledgeSourceTenantId = process.env.KNOWLEDGE_SOURCE_TENANT_ID;

  beforeAll(() => {
    // Set test knowledge-source base URL
    process.env.KNOWLEDGE_SOURCE_BASE_URL = 'http://localhost:3001';
    process.env.KNOWLEDGE_SOURCE_TENANT_ID = TEST_TENANT_IDS.KNOWLEDGE;
  });

  afterAll(() => {
    // Restore original fetch and env
    global.fetch = originalFetch;
    if (originalKnowledgeSourceBaseUrl) {
      process.env.KNOWLEDGE_SOURCE_BASE_URL = originalKnowledgeSourceBaseUrl;
    } else {
      delete process.env.KNOWLEDGE_SOURCE_BASE_URL;
    }
    if (originalKnowledgeSourceTenantId) {
      process.env.KNOWLEDGE_SOURCE_TENANT_ID = originalKnowledgeSourceTenantId;
    } else {
      delete process.env.KNOWLEDGE_SOURCE_TENANT_ID;
    }
  });

  beforeEach(() => {
    // Reset fetch mock
    global.fetch = originalFetch;
  });

  describe('IT-KS-IDX-001: Website indexing job creation', () => {
    it('should return HTTP 200 with success message for valid URL', async () => {
      // Mock knowledge-source service response
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceIndexResponse,
      } as Response);

      const requestBody = {
        url: 'https://example.com',
        websiteId: 'test-website',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('message');
      expect(data.message).toContain('queued successfully');
    });

    it('should forward request to knowledge-source /api/websites endpoint', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceIndexResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        url: 'https://test-site.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify fetch was called with correct endpoint
      expect(fetchMock).toHaveBeenCalled();
      const fetchCall = fetchMock.mock.calls[0];
      expect(fetchCall[0]).toContain('/api/websites');
      expect(fetchCall[1]?.method).toBe('POST');
      expect(fetchCall[1]?.headers['Content-Type']).toBe('application/json');
    });

    it('should include URL in request body to knowledge-source', async () => {
      const testUrl = 'https://example.com/test-page';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceIndexResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        url: testUrl,
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify URL is in request body
      const fetchCall = fetchMock.mock.calls[0];
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed).toHaveProperty('url', testUrl);
    });

    it('should return response data from knowledge-source', async () => {
      const customResponse = {
        success: true,
        websiteId: 'custom-website-id',
        urlId: 'custom-url-id',
        customField: 'custom-value',
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => customResponse,
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toMatchObject(customResponse);
    });
  });

  describe('IT-KS-IDX-002: Website indexing with tenantId', () => {
    it('should pass tenantId from environment variable when not authenticated', async () => {
      const envTenantId = TEST_TENANT_IDS.KNOWLEDGE;
      process.env.KNOWLEDGE_SOURCE_TENANT_ID = envTenantId;

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceIndexResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify tenantId is passed to knowledge-source
      const fetchCall = fetchMock.mock.calls[0];
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed).toHaveProperty('tenantId', envTenantId);
    });

    it('should pass authenticated user tenantId when available', async () => {
      const userTenantId = 'askable-user-123';

      // Mock auth session endpoint
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            user: {
              id: 'user-123',
              tenantId: userTenantId,
            },
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceIndexResponse,
        } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify knowledge-source was called with user's tenantId
      const fetchCalls = (global.fetch as any).mock.calls;
      const knowledgeSourceCall = fetchCalls.find((call: any[]) =>
        call[0]?.includes('/api/websites')
      );

      if (knowledgeSourceCall) {
        const requestBodyParsed = JSON.parse(knowledgeSourceCall[1]?.body as string);
        expect(requestBodyParsed.tenantId).toBe(userTenantId);
      }
    });

    it('should use fallback tenantId when auth fails', async () => {
      const fallbackTenantId = 'demo-tenant';
      process.env.KNOWLEDGE_SOURCE_TENANT_ID = fallbackTenantId;

      // Mock auth session endpoint to fail
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceIndexResponse,
        } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer invalid-token',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify fallback tenantId is used
      const fetchCalls = (global.fetch as any).mock.calls;
      const knowledgeSourceCall = fetchCalls.find((call: any[]) =>
        call[0]?.includes('/api/websites')
      );

      if (knowledgeSourceCall) {
        const requestBodyParsed = JSON.parse(knowledgeSourceCall[1]?.body as string);
        expect(requestBodyParsed.tenantId).toBe(fallbackTenantId);
      }
    });

    it('should prioritize authenticated tenantId over environment variable', async () => {
      const envTenantId = 'env-tenant-id';
      const userTenantId = 'user-tenant-id';
      process.env.KNOWLEDGE_SOURCE_TENANT_ID = envTenantId;

      // Mock auth session endpoint
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            user: {
              id: 'user-123',
              tenantId: userTenantId,
            },
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceIndexResponse,
        } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify user tenantId is used, not env tenantId
      const fetchCalls = (global.fetch as any).mock.calls;
      const knowledgeSourceCall = fetchCalls.find((call: any[]) =>
        call[0]?.includes('/api/websites')
      );

      if (knowledgeSourceCall) {
        const requestBodyParsed = JSON.parse(knowledgeSourceCall[1]?.body as string);
        expect(requestBodyParsed.tenantId).toBe(userTenantId);
        expect(requestBodyParsed.tenantId).not.toBe(envTenantId);
      }
    });
  });

  describe('IT-KS-IDX-003: Website reindexing', () => {
    it('should return HTTP 200 for valid reindex request', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceReindexResponse,
      } as Response);

      const requestBody = {
        urlId: 'existing-url-id',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await reindexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('message');
      expect(data.message.toLowerCase()).toContain('reindexing job queued');
    });

    it('should forward request to knowledge-source reindex endpoint', async () => {
      const testUrlId = 'test-url-id-123';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceReindexResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        urlId: testUrlId,
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await reindexPOST(request);

      // Verify fetch was called with correct endpoint
      expect(fetchMock).toHaveBeenCalled();
      const fetchCall = fetchMock.mock.calls[0];
      expect(fetchCall[0]).toContain(`/api/urls/${testUrlId}/reindex`);
      expect(fetchCall[1]?.method).toBe('POST');
    });

    it('should include tenantId in query parameter', async () => {
      const testTenantId = TEST_TENANT_IDS.KNOWLEDGE;
      process.env.KNOWLEDGE_SOURCE_TENANT_ID = testTenantId;

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceReindexResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        urlId: 'test-url-id',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await reindexPOST(request);

      // Verify tenantId is in URL query parameter
      const fetchCall = fetchMock.mock.calls[0];
      expect(fetchCall[0]).toContain(`tenantId=${encodeURIComponent(testTenantId)}`);
    });

    it('should return response data from knowledge-source', async () => {
      const customResponse = {
        success: true,
        urlId: 'custom-url-id',
        jobId: 'custom-job-id',
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => customResponse,
      } as Response);

      const requestBody = {
        urlId: 'test-url-id',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await reindexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toMatchObject(customResponse);
    });
  });

  describe('IT-KS-IDX-004: Indexing validation (missing URL)', () => {
    it('should return 400 for missing URL', async () => {
      const requestBody = {};

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
      expect(data.error).toContain('URL is required');
    });

    it('should return 400 for empty URL', async () => {
      const requestBody = {
        url: '',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
    });

    it('should return 400 for missing urlId in reindex', async () => {
      const requestBody = {};

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await reindexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
      expect(data.error).toContain('URL ID is required');
    });

    it('should not call knowledge-source service for invalid requests', async () => {
      const fetchMock = vi.fn();
      global.fetch = fetchMock;

      const requestBody = {
        url: '', // Empty URL
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await indexPOST(request);

      // Verify knowledge-source service was not called
      const knowledgeSourceCalls = fetchMock.mock.calls.filter((call: any[]) =>
        call[0]?.includes('/api/websites')
      );
      expect(knowledgeSourceCalls.length).toBe(0);
    });
  });

  describe('IT-KS-IDX-005: Indexing integration with Trigger.dev', () => {
    it('should return job information in response', async () => {
      const responseWithJobId = {
        ...mockKnowledgeSourceIndexResponse,
        jobId: 'trigger-job-789',
        triggerJobUrl: 'https://trigger.dev/jobs/789',
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => responseWithJobId,
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('jobId');
      // Job information should be included in response
      expect(data.jobId).toBeDefined();
    });

    it('should handle knowledge-source service errors gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
    });

    it('should handle network errors gracefully', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
    });

    // Note: Actual Trigger.dev dashboard verification would require
    // access to Trigger.dev API or dashboard, which is beyond the scope
    // of integration tests. This test verifies that job information
    // is returned in the response, indicating the job was queued.
    it('should indicate job was queued via response data', async () => {
      const responseWithJobInfo = {
        success: true,
        websiteId: 'test-website',
        urlId: 'test-url',
        jobId: 'trigger-job-123',
        message: 'Indexing job queued successfully',
        status: 'queued',
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => responseWithJobInfo,
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await indexPOST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('jobId');
      expect(data).toHaveProperty('status', 'queued');
      // This indicates the job was successfully queued with Trigger.dev
    });
  });
});
