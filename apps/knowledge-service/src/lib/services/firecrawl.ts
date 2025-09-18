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
  tenantId
}: {
  url: string
  websiteId: string
  tenantId: string
}): Promise<DiscoveredUrl[]> {
  try {
    // Use Firecrawl to discover URLs from the website
    const crawlResult = await firecrawl.crawl(url, {
      scrapeOptions: {
        includes: ['*'], // Include all pages
        excludes: ['*.pdf', '*.jpg', '*.png', '*.gif', '*.svg'], // Exclude binary files
        limit: 1000 // Limit to 1000 pages to avoid overwhelming the system
      }
    })

    if (!crawlResult || !crawlResult.data) {
      throw new Error('Failed to crawl website with Firecrawl')
    }

    // Extract URLs from the crawl result
    const discoveredUrls = crawlResult.data.map((page: any) => ({
      url: page.metadata?.sourceURL || page.url,
      tenantId,
      websiteId,
      status: 'DISCOVERED' as const
    }))

    // Store URLs in database with skipDuplicates to avoid conflicts
    const result = await db.askbDiscoveredUrl.createMany({
      data: discoveredUrls,
      skipDuplicates: true
    })

    // Fetch the created records to return them
    const createdUrls = await db.askbDiscoveredUrl.findMany({
      where: {
        websiteId,
        tenantId,
        url: {
          in: discoveredUrls.map(u => u.url)
        }
      }
    })

    return createdUrls.map((url: any) => ({
      id: url.id,
      url: url.url,
      tenantId: url.tenantId,
      websiteId: url.websiteId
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
      tenantId
    })
  } catch (error) {
    console.error('Error discovering new URLs:', error)
    throw new Error(`Failed to discover new URLs: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
