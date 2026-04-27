import type { MetadataRoute } from 'next';

const baseUrl = 'https://askable.gentic.in';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
      {
        userAgent: ['Googlebot', 'Bingbot', 'Google-Extended', 'GPTBot', 'ChatGPT-User', 'ClaudeBot', 'CCBot', 'PerplexityBot'],
        allow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
