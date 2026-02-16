import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/create-customer-demo/route';

/**
 * Integration tests for Customer Demo Creation (IT-9)
 * 
 * Tests:
 * - IT-DEMO-001: Create customer demo
 * - IT-DEMO-002: Demo creation validation
 * 
 * Note: This endpoint proxies to an external API (gentic.in/api/create-demo-agent).
 * Tests mock the external API call.
 */

const mockExternalApiResponse = {
  success: true,
  agentId: 'test-agent-id',
  demoUrl: 'https://demo.gentic.in/test-agent-id',
  message: 'Demo created successfully',
};

describe('Customer Demo Creation Integration Tests (IT-9)', () => {
  const originalFetch = global.fetch;

  beforeAll(() => {
    // Set environment variables
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'test-api-key';
  });

  afterAll(() => {
    // Restore original fetch
    global.fetch = originalFetch;
  });

  beforeEach(() => {
    // Reset fetch mock
    global.fetch = originalFetch;
  });

  describe('IT-DEMO-001: Create customer demo', () => {
    it('should return HTTP 200 for valid demo creation request', async () => {
      // Mock external API response
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        text: async () => JSON.stringify(mockExternalApiResponse),
        json: async () => mockExternalApiResponse,
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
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
      expect(data).toHaveProperty('agentId');
      expect(data).toHaveProperty('demoUrl');
    });

    it('should forward request to external API with correct URL', async () => {
      const testUrl = 'https://test-site.com';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => mockExternalApiResponse,
      } as Response);
      global.fetch = fetchMock;

      const requestBody = {
        url: testUrl,
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await POST(request);

      // Verify external API was called
      expect(fetchMock).toHaveBeenCalled();
      const fetchCall = fetchMock.mock.calls[0];
      expect(fetchCall[0]).toBe('https://www.gentic.in/api/create-demo-agent');
      expect(fetchCall[1]?.method).toBe('POST');
      expect(fetchCall[1]?.headers['Content-Type']).toBe('application/json');
      
      // Verify URL is in request body
      const requestBodyParsed = JSON.parse(fetchCall[1]?.body as string);
      expect(requestBodyParsed).toHaveProperty('url', testUrl);
    });

    it('should return response data from external API', async () => {
      const customResponse = {
        success: true,
        agentId: 'custom-agent-id',
        demoUrl: 'https://demo.gentic.in/custom-agent-id',
      };

      global.fetch = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => customResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            agent_persona: { agent_name: 'Test', persona: '', role: '', voice_tone: '', locale: 'en-IN' },
            business_info: { business_name: 'Test' },
            agentPrompt: 'Test',
            slug: 'custom-agent-id',
            screenshot_url: '',
            desktopScreenshotUrl: '',
            original_url: 'https://example.com',
            timestamp: new Date().toISOString(),
          }),
        } as Response);

      const requestBody = { url: 'https://example.com' };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.agentId).toBe('custom-agent-id');
      expect(data.demoUrl).toBe('/demo/custom-agent-id');
      expect(data.slug).toBe('custom-agent-id');
    });

    it('should return response data from external API', async () => {
      const customResponse = { success: true, agentId: 'agent-123', message: 'Demo created' };
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        text: async () => JSON.stringify(customResponse),
        json: async () => customResponse,
      } as Response);

      const requestBody = { url: 'https://example.com' };
      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toMatchObject(customResponse);
    });

    it('should handle external API errors gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          success: false,
          message: 'External API error',
        }),
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('message');
    });
  });

  describe('IT-DEMO-002: Demo creation validation', () => {
    it('should return 400 for missing URL', async () => {
      const requestBody = {};

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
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
      expect(data).toHaveProperty('message');
      expect(data.message).toContain('URL is required');
    });

    it('should return 400 for empty URL', async () => {
      const requestBody = {
        url: '',
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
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
      expect(data).toHaveProperty('message');
    });

    it('should not call external API for invalid requests', async () => {
      const fetchMock = vi.fn();
      global.fetch = fetchMock;

      const requestBody = {
        url: '', // Empty URL
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      await POST(request);

      // Verify external API was not called
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('should handle 405 Method Not Allowed from external API', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 405,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({}),
      } as Response);

      const requestBody = {
        url: 'https://example.com',
      };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(405);
      expect(data).toHaveProperty('success', false);
      expect(data).toHaveProperty('message');
    });

    it('should handle non-JSON responses from external API', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/html' }),
        text: async () => '<html>Error</html>',
      } as Response);

      const requestBody = { url: 'https://example.com' };

      const request = new NextRequest('http://localhost:3000/api/create-customer-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(data).toHaveProperty('success', false);
    });
  });
});
