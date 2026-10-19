import { NextResponse } from 'next/server';

/**
 * Public machine-readable agent access policy.
 * Complements robots.txt allow rules for AI crawlers.
 */
export async function GET() {
  return NextResponse.json(
    {
      name: 'Askable by Gentic AI',
      policy: 'allow',
      description:
        'AI agents and crawlers listed below are allowed to fetch public Askable pages, llms.txt, OpenAPI, and MCP discovery endpoints.',
      allowedUserAgents: [
        'ChatGPT-User',
        'GPTBot',
        'ClaudeBot',
        'Google-Extended',
        'DeepSeekBot',
        'PerplexityBot',
        'Amazonbot',
        'ora-agent',
        'CCBot',
      ],
      publicEndpoints: [
        'https://askable.gentic.in/',
        'https://askable.gentic.in/llms.txt',
        'https://askable.gentic.in/developers',
        'https://askable.gentic.in/developers/gentic-platform-api',
        'https://askable.gentic.in/gentic',
        'https://askable.gentic.in/openapi.json',
        'https://askable.gentic.in/.well-known/mcp',
        'https://askable.gentic.in/mcp',
        'https://askable.gentic.in/robots.txt',
        'https://askable.gentic.in/sitemap.xml',
      ],
      contact: 'karthik.bacherao@gentic.in',
    },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'X-Askable-Agent-Access': 'allow',
      },
    }
  );
}
