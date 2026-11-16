import type { MetadataRoute } from 'next';
import { armIdFromPath, getSiteBaseUrl, loadExperimentBrief } from '@/lib/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const brief = loadExperimentBrief();
  const base = getSiteBaseUrl().replace(/\/$/, '');
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: base,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  for (const arm of brief.arms) {
    const armId = armIdFromPath(arm.path);
    entries.push({
      url: `${base}/e/${encodeURIComponent(armId)}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    });
  }

  return entries;
}