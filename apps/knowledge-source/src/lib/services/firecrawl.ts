/* eslint-disable @typescript-eslint/no-explicit-any */
import FirecrawlApp from 'firecrawl'
import { db } from '@/lib/db'

const FIRECRAWL_BASE = (process.env.FIRECRAWL_BASE_URL || 'http://localhost:3002').replace(/\/$/, '')
const FIRECRAWL_INSECURE_SSL = (process.env.FIRECRAWL_INSECURE_SSL || '').toLowerCase() === 'true'

let firecrawlClient: FirecrawlApp | undefined

function resolveFirecrawlApiKey(): string {
  const fromEnv = process.env.FIRECRAWL_API_KEY?.trim()
  if (fromEnv) {
    return fromEnv
  }
  const isSelfHosted =
    FIRECRAWL_BASE.includes('localhost') ||
    FIRECRAWL_BASE.includes('127.0.0.1') ||
    (process.env.FIRECRAWL_SELF_HOSTED || '').toLowerCase() === 'true'
  if (isSelfHosted) {
    return `self-hosted`
  }
  throw new Error(
    `API key is required for the cloud API. Set FIRECRAWL_API_KEY env or pass apiKey.`,
  )
}

/** Lazy client — avoids Firecrawl SDK init during `next build`. */
function getFirecrawlClient(): FirecrawlApp {
  if (!firecrawlClient) {
    firecrawlClient = new FirecrawlApp({
      apiKey: resolveFirecrawlApiKey(),
      // @ts-ignore - vendor accepts baseUrl or baseURL
      baseUrl: FIRECRAWL_BASE,
      // @ts-ignore
      baseURL: FIRECRAWL_BASE,
    })
  }
  return firecrawlClient
}

async function crawlWithFallback(targetUrl: string): Promise<any> {
  // First try SDK
  try {
    const result = await getFirecrawlClient().crawl(targetUrl, {
      limit: 100,
      scrapeOptions: { formats: ['links'] },
    })
    if (result && result.data) {
      console.log('[Firecrawl][SDK] crawl success', {
        url: targetUrl,
        items: Array.isArray(result.data) ? result.data.length : 0,
        sample: Array.isArray(result.data)
          ? result.data.slice(0, 5).map((p: any) => p?.metadata?.sourceURL || p?.url).filter(Boolean)
          : []
      })
      return result
    }
  } catch (err) {
    console.warn('Firecrawl SDK crawl failed, trying HTTP fallback:', err)
  }

  // Fallback to HTTP POST
  // Allow self-signed certs for local HTTPS if explicitly enabled or using localhost
  if (FIRECRAWL_BASE.startsWith('https://') && (FIRECRAWL_INSECURE_SSL || FIRECRAWL_BASE.includes('localhost'))) {
    // eslint-disable-next-line no-process-env
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  const resp = await fetch(`${FIRECRAWL_BASE}/v1/crawl`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.FIRECRAWL_API_KEY ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      url: targetUrl,
      limit: 100,
      scrapeOptions: { formats: ['links'] },
    }),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout))

  if (!resp.ok) {
    const text = await resp.text()
    throw new Error(`Firecrawl HTTP fallback failed: ${resp.status} ${text}`)
  }

  const json = await resp.json()

  // If the API responds with an async job id, poll until completed
  if (json?.id && !json?.data) {
    const jobId = json.id as string
    console.log('[Firecrawl][HTTP] crawl enqueued', { url: targetUrl, jobId })
    const start = Date.now()
    const maxMs = 560_000
    const intervalMs = 1500
    // Poll for up to 60s
    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (Date.now() - start > maxMs) {
        throw new Error(`Firecrawl job polling timed out after ${maxMs}ms for ${jobId}`)
      }
      const r = await fetch(`${FIRECRAWL_BASE}/v1/crawl/${jobId}`)
      if (!r.ok) {
        const t = await r.text()
        throw new Error(`Firecrawl job fetch failed: ${r.status} ${t}`)
      }
      const j = await r.json()
      if (j?.status === 'completed' && Array.isArray(j?.data)) {
        const items = j.data.length
        const sample = j.data.slice(0, 5).map((p: any) => p?.metadata?.sourceURL || p?.url).filter(Boolean)
        console.log('[Firecrawl][HTTP] crawl completed', { url: targetUrl, jobId, items, sample })
        return { data: j.data }
      }
      if (j?.status === 'failed') {
        throw new Error(`Firecrawl job failed for ${jobId}`)
      }
      await new Promise(res => setTimeout(res, intervalMs))
    }
  }

  const normalized = json?.data ? json : { data: json }
  const items = Array.isArray(normalized.data) ? normalized.data.length : 0
  const sample = Array.isArray(normalized.data)
    ? normalized.data.slice(0, 5).map((p: any) => p?.metadata?.sourceURL || p?.url).filter(Boolean)
    : []
  console.log('[Firecrawl][HTTP] crawl success', { url: targetUrl, items, sample })
  return normalized
}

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
    // Use Firecrawl with HTTP fallback to discover URLs from the website
    const crawlResult = await crawlWithFallback(url)
    console.log('[Firecrawl] raw crawlResult keys', Object.keys(crawlResult || {}))

    if (!crawlResult || !crawlResult.data) {
      throw new Error('Failed to crawl website with Firecrawl')
    }
    if (!Array.isArray(crawlResult.data)) {
      console.warn('[Firecrawl] Unexpected crawlResult.data shape, expected array', typeof crawlResult.data)
      console.log('found 0 links')
      return []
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
