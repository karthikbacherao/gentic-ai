import type { MetadataRoute } from 'next';
import { AI_AGENT_USER_AGENTS } from '@/lib/agentic/ai-crawlers';

/**
 * Explicitly allow major AI agent crawlers. Disallow only admin and private API
 * surfaces — public developer docs, OpenAPI, llms.txt, and MCP stay crawlable.
 */
export default function robots(): MetadataRoute.Robots {
  const aiAllowRules: MetadataRoute.Robots['rules'] = AI_AGENT_USER_AGENTS.map((userAgent) => ({
    userAgent,
    allow: '/',
    disallow: ['/admin/'],
  }));

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/developers',
          '/developers/',
          '/openapi.json',
          '/llms.txt',
          '/llms-full.txt',
          '/mcp',
          '/.well-known/',
        ],
        disallow: ['/admin/', '/api/'],
      },
      ...aiAllowRules,
    ],
    sitemap: 'https://askable.gentic.in/sitemap.xml',
    host: 'https://askable.gentic.in',
  };
}
