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
  ]
}
