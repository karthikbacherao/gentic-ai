import type { MetadataRoute } from 'next'

const URL = "https://askable.gentic.in";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${URL}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
		{
      url: `${URL}/industries/bfsi`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
		{
      url: `${URL}/industries/travel`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
		{
      url: `${URL}/industries/realestate`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
		{
      url: `${URL}/industries/ecommerce`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
	]
}
