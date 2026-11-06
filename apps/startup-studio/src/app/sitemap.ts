import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseDate = new Date();

  return [
    {
      url: absoluteUrl('/'),
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: absoluteUrl('/llms.txt'),
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: absoluteUrl('/llms-full.txt'),
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/.well-known/agent-allowlist'),
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];
}
