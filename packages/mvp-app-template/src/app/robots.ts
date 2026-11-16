import type { MetadataRoute } from 'next';
import { getSiteBaseUrl, loadExperimentBrief } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  loadExperimentBrief();
  const base = getSiteBaseUrl().replace(/^http:\/\//, 'https://').replace(/^https:\/\/localhost/, 'http://localhost');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${base}/sitemap.xml`,
  };
}