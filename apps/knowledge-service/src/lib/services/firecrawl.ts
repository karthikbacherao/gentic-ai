/* eslint-disable @typescript-eslint/no-explicit-any */
import FirecrawlApp from 'firecrawl'
import { db } from '@/lib/db'

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY!
})

export interface DiscoveredUrl {
  id: string
  url: string
  tenantId: string
  websiteId: string
}

/**
 * Discovers URLs from a website using Firecrawl and stores them in the database
 * @param params - Object containing url, websiteId, and tenantId
 * @returns Array of discovered URL records
 */
export async function discoverAndStoreUrls({
  url,
  websiteId,
  tenantId,
  userId,
}: {
  url: string
  websiteId: string
  tenantId: string
  userId: string
}): Promise<DiscoveredUrl[]> {
  try {
    // Use Firecrawl to discover URLs from the website
    const crawlResult = await firecrawl.crawl(url, {
      // Firecrawl v2: supported body per docs – keep it strict to avoid 400s
      limit: 100,
      scrapeOptions: {
        formats: ['links'],
      },
    })

    if (!crawlResult || !crawlResult.data) {
      throw new Error('Failed to crawl website with Firecrawl')
    }
    console.log(`found ${crawlResult.data.length} links`);

    // Build frequency map for discovered URLs (simple normalization)
    const urlCounts = new Map<string, number>()
    for (const page of crawlResult.data) {
      const pageUrl: string = page?.metadata?.sourceURL || (page as any)?.url
      if (!pageUrl) continue
      const key = pageUrl
      urlCounts.set(key, (urlCounts.get(key) || 0) + 1)
    }

    const uniqueUrls = Array.from(urlCounts.keys())

    // Find which URLs already exist
    const existing = await db.askbDiscoveredUrl.findMany({
      where: {
        tenantId,
        url: { in: uniqueUrls },
      },
      select: { id: true, url: true },
    })
    const existingSet = new Set(existing.map(e => e.url))

    // Create new URLs with initial weight = count
    const newUrlsData = uniqueUrls
      .filter(u => !existingSet.has(u))
      .map(u => ({
        url: u,
        tenantId,
        userId,
        websiteId,
        status: 'DISCOVERED' as const,
        weight: urlCounts.get(u) || 1,
      }))

    console.log(`added ${newUrlsData.length} unique urls`);

    if (newUrlsData.length > 0) {
      await db.askbDiscoveredUrl.createMany({ data: newUrlsData })
    }

    // Increment weight for existing URLs by their count
    if (existing.length > 0) {
      await db.$transaction(
        existing.map(e =>
          db.askbDiscoveredUrl.update({
            where: { id: e.id },
            data: { weight: { increment: urlCounts.get(e.url) || 1 } },
          })
        )
      )
    }

    // Return all affected records
    const affected = await db.askbDiscoveredUrl.findMany({
      where: {
        tenantId,
        url: { in: uniqueUrls },
      },
      select: { id: true, url: true, tenantId: true, websiteId: true },
    })

    return affected.map((u: any) => ({
      id: u.id,
      url: u.url,
      tenantId: u.tenantId,
      websiteId: u.websiteId,
    }))
  } catch (error) {
    console.error('Error discovering URLs with Firecrawl:', error)
    throw new Error(`Failed to discover URLs: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Discovers new URLs for an existing website (used in weekly rescan)
 * @param websiteId - The website ID to rescan
 * @param tenantId - The tenant ID for multi-tenancy
 * @returns Array of newly discovered URL records
 */
export async function discoverNewUrls({
  websiteId,
  tenantId
}: {
  websiteId: string
  tenantId: string
}): Promise<DiscoveredUrl[]> {
  try {
    // Get the website URL first
    const website = await db.askbWebsite.findUnique({
      where: { id: websiteId, tenantId }
    })

    if (!website) {
      throw new Error('Website not found')
    }

    // Use the same discovery logic as above
    return await discoverAndStoreUrls({
      url: website.url,
      websiteId,
      tenantId,
      userId: website.userId,
    })
  } catch (error) {
    console.error('Error discovering new URLs:', error)
    throw new Error(`Failed to discover new URLs: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
