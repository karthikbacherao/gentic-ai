/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/page-discovery
 *
 * Three-mode page discovery for I3 (BASIC / SITEMAP / FULL_SITE).
 */

import type { CrawlMode } from '@/lib/ingestion/crawl-config'
import { resolveMaxPages } from '@/lib/ingestion/crawl-config'
import { resolveFirecrawlBaseUrl } from '@/lib/ingestion/firecrawl-base-url'
import { isUrlAllowedByRobots } from '@/lib/ingestion/robots-policy'

export type DiscoveredPageUrl = {
  url: string
  canonicalUrl: string
}

function normalizeUrl(raw: string, siteRoot: string): string | null {
  try {
    const base = new URL(siteRoot)
    const resolved = new URL(raw, base)
    resolved.hash = ``
    return resolved.toString()
  } catch {
    return null
  }
}

function sameSite(url: string, siteRoot: string): boolean {
  try {
    const a = new URL(url)
    const b = new URL(siteRoot)
    return a.hostname === b.hostname
  } catch {
    return false
  }
}

async function discoverViaFirecrawl(
  siteRoot: string,
  limit: number,
): Promise<string[]> {
  const base = resolveFirecrawlBaseUrl()
  const authHeaders: Record<string, string> = process.env.FIRECRAWL_API_KEY
    ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` }
    : {}

  const res = await fetch(`${base}/v1/crawl`, {
    method: `POST`,
    headers: {
      'Content-Type': `application/json`,
      ...authHeaders,
    },
    body: JSON.stringify({
      url: siteRoot,
      limit,
      scrapeOptions: { formats: [`links`] },
    }),
    signal: AbortSignal.timeout(120_000),
  })

  if (!res.ok) {
    throw new Error(`Firecrawl crawl failed: ${res.status}`)
  }

  let json = (await res.json()) as {
    id?: string
    status?: string
    data?: Array<{ metadata?: { sourceURL?: string }; url?: string }>
  }

  if (json.id && !json.data) {
    const jobId = json.id
    const start = Date.now()
    while (Date.now() - start < 120_000) {
      const poll = await fetch(`${base}/v1/crawl/${jobId}`, {
        headers: authHeaders,
      })
      if (!poll.ok) {
        break
      }
      json = (await poll.json()) as typeof json
      if (json.status === `completed` || Array.isArray(json.data)) {
        break
      }
      if (json.status === `failed`) {
        throw new Error(`Firecrawl crawl job failed`)
      }
      await new Promise((r) => setTimeout(r, 1500))
    }
  }

  const urls: string[] = []
  for (const page of json.data ?? []) {
    const u = page.metadata?.sourceURL ?? page.url
    if (u) {
      urls.push(u)
    }
  }
  return urls
}

async function discoverViaSitemap(siteRoot: string, limit: number): Promise<string[]> {
  const root = new URL(siteRoot)
  const candidates = [
    `${root.origin}/sitemap.xml`,
    `${root.origin}/sitemap_index.xml`,
  ]

  const found: string[] = []

  for (const sitemapUrl of candidates) {
    try {
      const res = await fetch(sitemapUrl, { signal: AbortSignal.timeout(15_000) })
      if (!res.ok) {
        continue
      }
      const xml = await res.text()
      const locs = Array.from(xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)).map(
        (m) => m[1] ?? ``,
      )
      found.push(...locs)
      if (found.length >= limit) {
        break
      }
    } catch {
      continue
    }
  }

  if (found.length === 0) {
    return discoverViaFirecrawl(siteRoot, Math.min(limit, 100))
  }

  return found.slice(0, limit)
}

/**
 * Discovers crawlable page URLs for a site root using the configured mode.
 */
export async function discoverPageUrls(input: {
  siteRootUrl: string
  crawlMode: CrawlMode
  maxPages?: number | null
}): Promise<DiscoveredPageUrl[]> {
  const policyLimit = resolveMaxPages(input.crawlMode, input.maxPages)
  const fullSiteCap = Number.parseInt(
    process.env.KNOWLEDGE_CRAWL_FULL_SITE_MAX ?? `500`,
    10,
  )
  const capped =
    input.crawlMode === `FULL_SITE`
      ? Math.min(input.maxPages ?? fullSiteCap, fullSiteCap)
      : policyLimit ?? 25

  let rawUrls: string[] = []

  if (input.crawlMode === `SITEMAP`) {
    rawUrls = await discoverViaSitemap(input.siteRootUrl, capped)
  } else {
    rawUrls = await discoverViaFirecrawl(input.siteRootUrl, capped)
  }

  const seen = new Set<string>()
  const result: DiscoveredPageUrl[] = []

  for (const raw of rawUrls) {
    const normalized = normalizeUrl(raw, input.siteRootUrl)
    if (!normalized || !sameSite(normalized, input.siteRootUrl)) {
      continue
    }
    if (seen.has(normalized)) {
      continue
    }
    if (!(await isUrlAllowedByRobots(normalized))) {
      continue
    }
    seen.add(normalized)
    result.push({ url: raw, canonicalUrl: normalized })
    if (result.length >= capped) {
      break
    }
  }

  return result
}
