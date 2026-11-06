import { NextResponse } from 'next/server';
import { absoluteUrl, LAUNCHOS_CONTACT_EMAIL, LAUNCHOS_SITE_NAME } from '@/lib/seo/site';

/**
 * Public machine-readable agent access policy.
 * Complements robots.txt allow rules for AI crawlers.
 */
export async function GET() {
  return NextResponse.json(
    {
      name: LAUNCHOS_SITE_NAME,
      policy: 'allow',
      description:
        'AI agents and crawlers listed below are allowed to fetch public LaunchOS pages, llms.txt, sitemap, and discovery endpoints.',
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
        absoluteUrl('/'),
        absoluteUrl('/llms.txt'),
        absoluteUrl('/llms-full.txt'),
        absoluteUrl('/robots.txt'),
        absoluteUrl('/sitemap.xml'),
        absoluteUrl('/.well-known/agent-allowlist'),
      ],
      contact: LAUNCHOS_CONTACT_EMAIL,
    },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'X-LaunchOS-Agent-Access': 'allow',
      },
    },
  );
}
