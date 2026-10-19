import { describe, expect, it } from 'vitest';
import { GET as getMarkdown } from '@/app/api/markdown/[[...slug]]/route';
import { GET as getOpenApi } from '@/app/openapi.json/route';
import { GET as getMcpManifest } from '@/app/.well-known/mcp/route';
import { GET as getMcpCard } from '@/app/.well-known/mcp/server-card.json/route';
import { POST as postMcp, GET as getMcp } from '@/app/mcp/route';
import { GET as getApiCatchAll } from '@/app/api/[...slug]/route';
import { platformError } from '@/lib/platform/errors';

describe('markdown negotiation route', () => {
  it('returns homepage markdown with Vary: Accept, Accept-Encoding', async () => {
    const res = await getMarkdown(new Request('http://localhost/api/markdown/'), {
      params: Promise.resolve({ slug: undefined }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/markdown');
    expect(res.headers.get('Vary')).toBe('Accept, Accept-Encoding');
    const body = await res.text();
    expect(body).toContain('Askable by Gentic AI');
    expect(body.length).toBeGreaterThan(500);
  });

  it('returns markdown 404 for unknown paths', async () => {
    const res = await getMarkdown(new Request('http://localhost/api/markdown/does-not-exist'), {
      params: Promise.resolve({ slug: ['does-not-exist'] }),
    });
    expect(res.status).toBe(404);
    expect(res.headers.get('Content-Type')).toContain('text/markdown');
    const body = await res.text();
    expect(body).toContain('404');
    expect(body).toContain('llms.txt');
    expect(body).toContain('sitemap.xml');
  });
});

describe('openapi and mcp routes', () => {
  it('serves OpenAPI JSON', async () => {
    const res = await getOpenApi();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.openapi).toBe('3.1.0');
    expect(json.info.title).toContain('Askable');
  });

  it('serves /.well-known/mcp manifest', async () => {
    const res = await getMcpManifest();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.endpoints[0].transport).toBe('streamable-http');
  });

  it('serves MCP server card', async () => {
    const res = await getMcpCard();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.transport.type).toBe('streamable-http');
  });

  it('completes MCP initialize handshake over Streamable HTTP', async () => {
    const res = await postMcp(
      new Request('http://localhost/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'MCP-Protocol-Version': '2025-11-25',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-11-25',
            capabilities: {},
            clientInfo: { name: 'test', version: '1.0.0' },
          },
        }),
      })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.result.serverInfo.name).toBe('askable-gentic-ai');
    expect(json.result.protocolVersion).toBeTruthy();
  });

  it('GET /mcp returns discovery hint', async () => {
    const res = await getMcp();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.transport).toBe('streamable-http');
  });
});

describe('JSON API error responses', () => {
  it('returns structured JSON for unmatched API routes', async () => {
    const res = await getApiCatchAll(new Request('http://localhost/api/no-such-endpoint'), {
      params: Promise.resolve({ slug: ['no-such-endpoint'] }),
    });
    expect(res.status).toBe(404);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.code).toBe('not_found');
    expect(json.error).toBeTruthy();
    expect(json.resolution).toContain('openapi');
    expect(json.docsUrl).toContain('openapi.json');
  });

  it('platformError includes code, message, and resolution', async () => {
    const res = platformError(401, 'unauthorized', 'Missing bearer token');
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.code).toBe('unauthorized');
    expect(json.message).toBe('Missing bearer token');
    expect(json.resolution).toMatch(/Bearer|token/i);
    expect(json.docsUrl).toContain('/developers');
  });
});
