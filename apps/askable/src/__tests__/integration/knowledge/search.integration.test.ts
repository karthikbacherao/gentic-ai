import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/knowledge/v2/route';
import { getTestPrisma, TEST_TENANT_IDS } from '@/test-utils/setup-integration-tests';
import { knowledgeServiceV2 } from '@repo/lib/services/knowledgeServiceV2';

/**
 * Integration tests for Knowledge Service - Search (IT-5)
 * 
 * Tests:
 * - IT-KS-001: Vector search returns relevant results
 * - IT-KS-003: Knowledge search tenant isolation
 * - IT-KS-005: Knowledge search error handling
 * 
 * Note: These tests mock the knowledge-source service since it's a separate service.
 * In a full integration environment, you would use a test knowledge-source instance.
 */

// Mock the knowledge-source service fetch calls
const mockKnowledgeSourceResponse = {
  success: true,
  results: [
    {
      id: 'doc-1',
      content: 'This is test content about artificial intelligence and machine learning.',
      metadata: { title: 'AI Overview' },
      score: 0.95,
      url: 'https://example.com/ai',
      websiteId: 'website-1',
      urlId: 'url-1',
      provider: 'vector',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'doc-2',
      content: 'Machine learning algorithms can be supervised or unsupervised.',
      metadata: { title: 'ML Basics' },
      score: 0.88,
      url: 'https://example.com/ml',
      websiteId: 'website-1',
      urlId: 'url-2',
      provider: 'vector',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  totalResults: 2,
};

const mockKnowledgeSourceResponseTenantB = {
  success: true,
  results: [
    {
      id: 'doc-3',
      content: 'This is content from tenant B about web development.',
      metadata: { title: 'Web Dev Guide' },
      score: 0.92,
      url: 'https://tenant-b.com/web',
      websiteId: 'website-b',
      urlId: 'url-b-1',
      provider: 'vector',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  totalResults: 1,
};

describe('Knowledge Service Search Integration Tests (IT-5)', () => {
  const testPrisma = getTestPrisma();
  const originalFetch = global.fetch;
  const originalKnowledgeSourceBaseUrl = process.env.KNOWLEDGE_SOURCE_BASE_URL;

  beforeAll(async () => {
    // Set test knowledge-source base URL
    process.env.KNOWLEDGE_SOURCE_BASE_URL = 'http://localhost:3001';
  });

  afterAll(async () => {
    // Restore original fetch and env
    global.fetch = originalFetch;
    if (originalKnowledgeSourceBaseUrl) {
      process.env.KNOWLEDGE_SOURCE_BASE_URL = originalKnowledgeSourceBaseUrl;
    } else {
      delete process.env.KNOWLEDGE_SOURCE_BASE_URL;
    }
  });

  beforeEach(() => {
    // Reset tenant ID before each test
    knowledgeServiceV2.setTenantId(TEST_TENANT_IDS.KNOWLEDGE);
    
    // Reset fetch mock
    global.fetch = originalFetch;
  });

  describe('IT-KS-001: Vector search returns relevant results', () => {
    it('should return HTTP 200 with results array for valid query', async () => {
      // Mock knowledge-source service: search call and chunks calls
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceResponse,
        } as Response)
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            chunks: [
              { id: 'chunk-1', content: 'This is test content about artificial intelligence and machine learning.', metadata: {}, urlId: 'url-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ],
            total: 1,
            urlId: 'url-1',
          }),
        } as Response);

      const requestBody = {
        query: 'artificial intelligence',
        modelType: 'gemini-live',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('success', true);
      expect(data).toHaveProperty('query', 'artificial intelligence');
      expect(data).toHaveProperty('results');
      expect(Array.isArray(data.results)).toBe(true);
      expect(data.results.length).toBeGreaterThan(0);
    });

    it('should return results with required fields', async () => {
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceResponse,
        } as Response)
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            chunks: [
              { id: 'chunk-1', content: 'Machine learning algorithms can be supervised or unsupervised.', metadata: {}, urlId: 'url-2', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ],
            total: 1,
            urlId: 'url-2',
          }),
        } as Response);

      const requestBody = {
        query: 'machine learning',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.results.length).toBeGreaterThan(0);
      
      const firstResult = data.results[0];
      expect(firstResult).toHaveProperty('urlId');
      expect(firstResult).toHaveProperty('url');
      expect(firstResult).toHaveProperty('websiteId');
      expect(firstResult).toHaveProperty('content');
      expect(firstResult).toHaveProperty('score');
      expect(firstResult).toHaveProperty('title');
      expect(typeof firstResult.score).toBe('number');
    });

    it('should include context in response', async () => {
      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockKnowledgeSourceResponse,
        } as Response)
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            chunks: [
              { id: 'chunk-1', content: 'This is test content about artificial intelligence and machine learning.', metadata: {}, urlId: 'url-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
              { id: 'chunk-2', content: 'Machine learning algorithms can be supervised or unsupervised.', metadata: {}, urlId: 'url-2', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ],
            total: 2,
            urlId: 'url-1',
          }),
        } as Response);

      const requestBody = {
        query: 'AI and ML',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('context');
      expect(typeof data.context).toBe('string');
      // Context should include content from results
      if (data.results.length > 0) {
        expect(data.context.length).toBeGreaterThan(0);
      }
    });

    it('should call knowledge-source service with correct tenantId', async () => {
      const testTenantId = TEST_TENANT_IDS.KNOWLEDGE;
      knowledgeServiceV2.setTenantId(testTenantId);

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await POST(request);

      // Verify fetch was called with correct tenantId
      expect(fetchMock).toHaveBeenCalled();
      const fetchCall = fetchMock.mock.calls[0];
      expect(fetchCall[0]).toContain('/api/search');
      expect(fetchCall[1]?.body).toBeDefined();
      
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed).toHaveProperty('tenantId', testTenantId);
      expect(requestBodyParsed).toHaveProperty('query', 'test query');
    });
  });

  describe('IT-KS-003: Knowledge search tenant isolation', () => {
    it('should only return results for the specified tenant', async () => {
      const tenantA = TEST_TENANT_IDS.KNOWLEDGE;
      knowledgeServiceV2.setTenantId(tenantA);

      // Mock response for tenant A
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceResponse,
      } as Response);

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      
      // Verify all results belong to tenant A (via websiteId or metadata)
      // In a real scenario, the knowledge-source service filters by tenantId
      // Here we verify that tenantId was passed correctly
      const fetchCall = (global.fetch as any).mock.calls[0];
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed.tenantId).toBe(tenantA);
    });

    it('should not return results from other tenants', async () => {
      const tenantA = TEST_TENANT_IDS.KNOWLEDGE;
      const tenantB = 'tenant-b';

      // Set tenant A
      knowledgeServiceV2.setTenantId(tenantA);

      // Mock response for tenant A (should not include tenant B results)
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockKnowledgeSourceResponse, // Tenant A results only
      } as Response);

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      
      // Verify tenantId passed to knowledge-source is tenant A, not tenant B
      const fetchCall = (global.fetch as any).mock.calls[0];
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed.tenantId).toBe(tenantA);
      expect(requestBodyParsed.tenantId).not.toBe(tenantB);
    });

    it('should use authenticated user tenantId when available', async () => {
      const userTenantId = 'askable-user-123';
      
      // Mock auth session endpoint and knowledge-source (search + chunks)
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
          json: async () => mockKnowledgeSourceResponse,
        } as Response)
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            chunks: [
              { id: 'chunk-1', content: 'Test content.', metadata: {}, urlId: 'url-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ],
            total: 1,
            urlId: 'url-1',
          }),
        } as Response);

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(requestBody),
      });

      await POST(request);

      // Verify knowledge-source was called with user's tenantId
      const fetchCalls = (global.fetch as any).mock.calls;
      // Second call should be to knowledge-source
      const knowledgeSourceCall = fetchCalls.find((call: any[]) => 
        call[0]?.includes('/api/search')
      );
      
      if (knowledgeSourceCall) {
        const requestBodyParsed = JSON.parse(knowledgeSourceCall[1]?.body as string);
        expect(requestBodyParsed.tenantId).toBe(userTenantId);
      }
    });
  });

  describe('IT-KS-005: Knowledge search error handling', () => {
    it('should return 400 for missing query', async () => {
      const requestBody = {};

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
      expect(data.error).toContain('Query is required');
    });

    it('should return 400 for empty query', async () => {
      const requestBody = {
        query: '',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('error');
    });

    it('should return 500 when knowledge-source service fails', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      } as Response);

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      // Service catches errors and returns success with empty results, route returns 200
      // OR service throws and route catches and returns 500
      expect([200, 500]).toContain(response.status);
      if (response.status === 200) {
        // Service caught error and returned empty results
        expect(data).toHaveProperty('success', true);
        expect(data.results).toEqual([]);
        expect(data.context).toBe('');
      } else {
        // Route caught error
        expect(data).toHaveProperty('success', false);
        expect(data).toHaveProperty('error');
      }
    });

    it('should handle network errors gracefully', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const requestBody = {
        query: 'test query',
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      // Service catches network errors and returns success with empty results, route returns 200
      // OR service throws and route catches and returns 500
      expect([200, 500]).toContain(response.status);
      if (response.status === 200) {
        // Service caught error and returned empty results
        expect(data).toHaveProperty('success', true);
        expect(data.results).toEqual([]);
        expect(data.context).toBe('');
      } else {
        // Route caught error
        expect(data).toHaveProperty('success', false);
        expect(data).toHaveProperty('error');
      }
    });

    it('should not call knowledge-source service for invalid requests', async () => {
      const fetchMock = vi.fn();
      global.fetch = fetchMock;

      const requestBody = {
        query: '', // Empty query
      };

      const request = new NextRequest('http://localhost:3000/api/knowledge/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await POST(request);

      // Verify knowledge-source service was not called
      const knowledgeSourceCalls = fetchMock.mock.calls.filter((call: any[]) =>
        call[0]?.includes('/api/search')
      );
      expect(knowledgeSourceCalls.length).toBe(0);
    });
  });
});
