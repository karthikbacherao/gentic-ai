import { describe, expect, it } from 'vitest';
import {
  MARKDOWN_VARY,
  appendVaryAccept,
  preferredType,
  markdownResponseHeaders,
} from '@/lib/agentic/accept-negotiation';
import { getAgentNotFoundMarkdown } from '@/lib/agentic/not-found-body';
import { getMarkdownForPath, askableHomepageMarkdown } from '@/cms/askable-homepage-markdown';
import { askableHomepageSsrContent } from '@/cms/askable-homepage-ssr';
import {
  getAskableOrganizationSchema,
  getAskableSoftwareApplicationSchema,
} from '@/lib/utils/seo';
import {
  getAskableMcpManifest,
  getAskableMcpServerCard,
  getAskableMcpToolResult,
  ASKABLE_MCP_TOOLS,
} from '@/lib/agentic/mcp-manifest';
import { getAskableOpenApiDocument } from '@/lib/agentic/openapi';
import { askableLlmsTxt } from '@/cms/askable-llms';

describe('accept negotiation', () => {
  it('prefers text/markdown when listed first', () => {
    expect(preferredType('text/markdown, text/html')).toBe('text/markdown');
  });

  it('prefers text/html by default and for browser-like Accept', () => {
    expect(preferredType(null)).toBe('text/html');
    expect(preferredType('text/html,application/xhtml+xml')).toBe('text/html');
  });

  it('falls back to text/html for Accept: application/json (agent reachability)', () => {
    expect(preferredType('application/json')).toBe('text/html');
    expect(preferredType('application/json, text/plain')).toBe('text/html');
  });

  it('returns null when all produced types are q=0 (406)', () => {
    expect(preferredType('text/html;q=0, text/markdown;q=0, */*;q=0')).toBe(null);
  });

  it('appends Accept and Accept-Encoding to Vary', () => {
    const headers = new Headers({ Vary: 'Accept-Encoding' });
    appendVaryAccept(headers);
    const vary = headers.get('Vary') || '';
    expect(vary.toLowerCase()).toContain('accept');
    expect(vary.toLowerCase()).toContain('accept-encoding');
  });

  it('sets markdown response Vary to Accept, Accept-Encoding', () => {
    const headers = markdownResponseHeaders() as Record<string, string>;
    expect(headers.Vary).toBe(MARKDOWN_VARY);
    expect(headers['Content-Type']).toContain('text/markdown');
  });
});

describe('agent not-found markdown', () => {
  it('points agents at sitemap, llms.txt, and developers', () => {
    const body = getAgentNotFoundMarkdown('/missing-path');
    expect(body).toContain('404');
    expect(body).toContain('/sitemap.xml');
    expect(body).toContain('/llms.txt');
    expect(body).toContain('/developers');
    expect(body).toContain('/missing-path');
  });
});

describe('homepage markdown and SSR content', () => {
  it('serves homepage markdown with Askable brand and 500+ chars', () => {
    const md = getMarkdownForPath('/');
    expect(md).toBe(askableHomepageMarkdown);
    expect(md!.length).toBeGreaterThan(500);
    expect(md).toContain('Askable by Gentic AI');
  });

  it('returns null for unknown paths (markdown 404 path)', () => {
    expect(getMarkdownForPath('/no-such-page')).toBeNull();
  });

  it('serves pricing markdown with current per-minute rates', () => {
    const md = getMarkdownForPath('/pricing');
    expect(md).toContain('1¢ per minute');
    expect(md).toContain('2¢ per minute');
    expect(md).toContain('Starter');
    expect(md).toContain('Build');
    expect(md).toContain('Scale');
  });

  it('SSR content exceeds 500 characters and includes hierarchical copy', () => {
    const { h1, heroSupportingParagraph, lead, sections } = askableHomepageSsrContent;
    const text = [
      h1,
      heroSupportingParagraph,
      lead,
      ...sections.flatMap((s) => [
        s.heading,
        s.body,
        ...('subsections' in s ? s.subsections.flatMap((sub) => [sub.heading, sub.body]) : []),
      ]),
    ].join(' ');
    expect(text.length).toBeGreaterThan(500);
    expect(h1).toContain('Askable');
    expect(heroSupportingParagraph.length).toBeGreaterThan(40);
    expect(sections.length).toBeGreaterThanOrEqual(2);
    expect(sections.some((s) => 'subsections' in s && s.subsections.length > 0)).toBe(true);
  });
});

describe('AI crawler allowlist', () => {
  it('recognizes major AI agent User-Agents', async () => {
    const { isAiAgentUserAgent, AI_AGENT_USER_AGENTS } = await import('@/lib/agentic/ai-crawlers');
    expect(AI_AGENT_USER_AGENTS).toContain('ChatGPT-User');
    expect(AI_AGENT_USER_AGENTS).toContain('ClaudeBot');
    expect(AI_AGENT_USER_AGENTS).toContain('Google-Extended');
    expect(AI_AGENT_USER_AGENTS).toContain('DeepSeekBot');
    expect(AI_AGENT_USER_AGENTS).toContain('ora-agent');
    expect(isAiAgentUserAgent('Mozilla/5.0; compatible; ChatGPT-User/1.0')).toBe(true);
    expect(isAiAgentUserAgent('ClaudeBot/1.0')).toBe(true);
    expect(isAiAgentUserAgent('Mozilla/5.0 Safari')).toBe(false);
  });
});

describe('organization and software JSON-LD completeness', () => {
  it('includes contactPoint with email/phone and PostalAddress', () => {
    const org = getAskableOrganizationSchema();
    expect(org['@type']).toBe('Organization');
    expect(org.address['@type']).toBe('PostalAddress');
    expect(org.address.addressLocality).toBe('Bengaluru');
    expect(org.address.postalCode).toBe('560048');
    expect(org.contactPoint.length).toBeGreaterThan(0);
    expect(org.contactPoint[0].email).toBe('karthik.bacherao@gentic.in');
    expect(org.contactPoint[0].telephone).toBeTruthy();
    expect(org.contactPoint[0].contactType).toBeTruthy();
  });

  it('includes SoftwareApplication url, description, category, and offers', () => {
    const app = getAskableSoftwareApplicationSchema();
    expect(app['@type']).toBe('SoftwareApplication');
    expect(app.url).toBe('https://askable.gentic.in');
    expect(app.description.length).toBeGreaterThan(40);
    expect(app.applicationCategory).toBeTruthy();
    expect(app.offers['@type']).toBe('Offer');
    expect(app.offers.url).toContain('/pricing');
  });
});

describe('developer discoverability surfaces', () => {
  it('lists Askable and Gentic developer resources in llms.txt', () => {
    expect(askableLlmsTxt).toContain('/developers');
    expect(askableLlmsTxt).toContain('/developers/api');
    expect(askableLlmsTxt).toContain('/developers/gentic-platform-api');
    expect(askableLlmsTxt).toContain('/gentic');
    expect(askableLlmsTxt).toContain('docs.gentic.in');
    expect(askableLlmsTxt).toContain('api.gentic.in/v1');
    expect(askableLlmsTxt).toContain('/.well-known/mcp');
    expect(askableLlmsTxt).toContain('@askable-ui/mcp');
    expect(askableLlmsTxt).toContain('Askable by Gentic AI');
    expect(askableLlmsTxt.toLowerCase()).toContain('gentic api');
  });

  it('publishes Gentic Platform APIs from docs.gentic.in (not Askable /api/platform)', async () => {
    const { genticPlatformApiDocs, formatGenticPlatformApisMarkdown } = await import(
      '@/cms/gentic-platform-apis'
    );
    expect(genticPlatformApiDocs.baseUrl).toBe('https://api.gentic.in/v1');
    expect(genticPlatformApiDocs.overviewUrl).toContain('docs.gentic.in');
    expect(genticPlatformApiDocs.groups.map((g) => g.name)).toEqual([
      'Agents',
      'Knowledge Sources',
      'Workflows',
    ]);
    const md = formatGenticPlatformApisMarkdown();
    expect(md).toContain('GET /agents');
    expect(md).toContain('/knowledge-sources');
    expect(md).toContain('/workflows');
    expect(md).not.toContain('askable.gentic.in/api/platform');
  });

  it('publishes OpenAPI with Askable product name', () => {
    const doc = getAskableOpenApiDocument();
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.info.title).toContain('Askable');
    expect(doc.paths['/login/session']).toBeTruthy();
  });
});

describe('MCP discovery and tools', () => {
  it('exposes SEP-1960 manifest with streamable-http endpoint', () => {
    const manifest = getAskableMcpManifest();
    expect(manifest.mcp_version).toBeTruthy();
    expect(manifest.endpoints[0].transport).toBe('streamable-http');
    expect(manifest.endpoints[0].url).toContain('/mcp');
  });

  it('exposes SEP-1649 server card', () => {
    const card = getAskableMcpServerCard();
    expect(card.serverInfo.name).toContain('askable');
    expect(card.transport.type).toBe('streamable-http');
  });

  it('returns structured results for public MCP tools', () => {
    expect(ASKABLE_MCP_TOOLS.length).toBeGreaterThanOrEqual(3);
    const info = getAskableMcpToolResult('get_askable_product_info') as { name: string };
    expect(info.name).toContain('Askable');
    const resources = getAskableMcpToolResult('list_askable_developer_resources') as {
      openapi: string;
    };
    expect(resources.openapi).toContain('/openapi.json');
  });
});
