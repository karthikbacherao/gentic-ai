import type { MetadataRoute } from 'next';
import { AI_AGENT_USER_AGENTS } from '@/lib/agentic/ai-crawlers';
import { absoluteUrl, LAUNCHOS_SITE_URL } from '@/lib/seo/site';

/**
 * Explicitly allow major AI agent crawlers. Disallow private API surfaces —
 * public landing, llms.txt, and discovery endpoints stay crawlable.
 */
export default function robots(): MetadataRoute.Robots {
  const aiAllowRules: MetadataRoute.Robots['rules'] = AI_AGENT_USER_AGENTS.map((userAgent) => ({
    userAgent,
    allow: '/',
    disallow: ['/api/'],
  }));

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/llms.txt', '/llms-full.txt', '/.well-known/'],
        disallow: ['/api/'],
      },
      ...aiAllowRules,
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: LAUNCHOS_SITE_URL,
  };
}
