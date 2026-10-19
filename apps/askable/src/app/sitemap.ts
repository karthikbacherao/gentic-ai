import type { MetadataRoute } from 'next'

const URL = "https://askable.gentic.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseDate = new Date();
  
  return [
    // Homepage
    {
      url: `${URL}`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 1,
    },
    // Industry Pages
    {
      url: `${URL}/industries/bfsi`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${URL}/industries/travel`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${URL}/industries/realestate`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${URL}/industries/ecommerce`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    // Core Commercial Pages
    {
      url: `${URL}/pricing`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${URL}/contact`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${URL}/agents`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${URL}/agents/website`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${URL}/agents/telephony`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${URL}/integrations`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${URL}/blog`,
      lastModified: baseDate,
      changeFrequency: 'daily',
      priority: 0.82,
    },
    {
      url: `${URL}/changelog`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${URL}/multi-agent-workflows`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.86,
    },
    {
      url: `${URL}/pdf-to-voice-ai-agent`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.86,
    },
    {
      url: `${URL}/trust-security-safety`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.84,
    },
    {
      url: `${URL}/methodology`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.82,
    },
    {
      url: `${URL}/crawl-policy`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${URL}/hi`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.84,
    },
    {
      url: `${URL}/mr`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.84,
    },
    {
      url: `${URL}/ta`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.84,
    },
    {
      url: `${URL}/llms.txt`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${URL}/llms-full.txt`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${URL}/developers`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.88,
    },
    {
      url: `${URL}/developers/api`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.86,
    },
    {
      url: `${URL}/developers/auth`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${URL}/developers/webhooks`,
      lastModified: baseDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${URL}/developers/mcp`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.86,
    },
    {
      url: `${URL}/developers/gentic-platform-api`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.87,
    },
    {
      url: `${URL}/gentic`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${URL}/gentic/developers`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${URL}/openapi.json`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.84,
    },
    {
      url: `${URL}/.well-known/mcp`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.82,
    },
    {
      url: `${URL}/mcp`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${URL}/rss.xml`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${URL}/blog/rss.xml`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${URL}/changelog/rss.xml`,
      lastModified: baseDate,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ]
}
