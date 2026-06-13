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

function siteHostnameKey(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, ``)
}

function isSameSiteHost(urlHostname: string, siteRootHostname: string): boolean {
  return siteHostnameKey(urlHostname) === siteHostnameKey(siteRootHostname)
}

function normalizeUrl(raw: string, siteRoot: string): string | null {
  try {
    const base = new URL(siteRoot)
    const resolved = new URL(raw, base)
    resolved.hash = ``
    if (isSameSiteHost(resolved.hostname, base.hostname)) {
      resolved.hostname = base.hostname
      resolved.protocol = base.protocol
    }
    return resolved.toString()
  } catch {
    return null
  }
}

function sameSite(url: string, siteRoot: string): boolean {
  try {
    return isSameSiteHost(new URL(url).hostname, new URL(siteRoot).hostname)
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

const SITEMAP_FETCH_TIMEOUT_MS = 15_000
const SITEMAP_MAX_NEST_DEPTH = 8

function isSitemapIndexXml(xml: string): boolean {
  return /<sitemapindex[\s>]/i.test(xml)
}

function extractLocUrls(xml: string): string[] {
  return Array.from(xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi))
    .map((m) => m[1]?.trim() ?? ``)
    .filter(Boolean)
}

/** Some sites list child sitemaps inside `<urlset>` instead of `<sitemapindex>`. */
function isLikelyChildSitemapUrl(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith(`.xml`)
  } catch {
    return false
  }
}

async function fetchSitemapXml(sitemapUrl: string): Promise<string | null> {
  try {
    const res = await fetch(sitemapUrl, {
      signal: AbortSignal.timeout(SITEMAP_FETCH_TIMEOUT_MS),
    })
    if (!res.ok) {
      return null
    }
    return await res.text()
  } catch {
    return null
  }
}

/**
 * Walks a sitemap or sitemap index, following nested child sitemaps until page URLs are collected.
 */
async function collectPageUrlsFromSitemap(input: {
  sitemapUrl: string
  limit: number
  pageUrls: string[]
  visited: Set<string>
  depth?: number
}): Promise<void> {
  if (input.pageUrls.length >= input.limit) {
    return
  }
  const depth = input.depth ?? 0
  if (depth > SITEMAP_MAX_NEST_DEPTH) {
    return
  }

  const normalizedSitemapUrl = normalizeUrl(input.sitemapUrl, input.sitemapUrl)
  if (!normalizedSitemapUrl || input.visited.has(normalizedSitemapUrl)) {
    return
  }
  input.visited.add(normalizedSitemapUrl)

  const xml = await fetchSitemapXml(normalizedSitemapUrl)
  if (!xml) {
    return
  }

  const locs = extractLocUrls(xml)
  if (locs.length === 0) {
    return
  }

  const childSitemapUrls = isSitemapIndexXml(xml)
    ? locs
    : locs.filter(isLikelyChildSitemapUrl)
  const pageUrls = isSitemapIndexXml(xml) ? [] : locs.filter((url) => !isLikelyChildSitemapUrl(url))

  for (const childSitemapUrl of childSitemapUrls) {
    if (input.pageUrls.length >= input.limit) {
      break
    }
    await collectPageUrlsFromSitemap({
      sitemapUrl: childSitemapUrl,
      limit: input.limit,
      pageUrls: input.pageUrls,
      visited: input.visited,
      depth: depth + 1,
    })
  }

  for (const pageUrl of pageUrls) {
    if (input.pageUrls.length >= input.limit) {
      break
    }
    input.pageUrls.push(pageUrl)
  }
}

function buildSitemapCandidateUrls(siteRoot: string): string[] {
  const root = new URL(siteRoot)
  const candidates = [
    `${root.origin}/sitemap.xml`,
    `${root.origin}/sitemap_index.xml`,
  ]

  const apexHost = siteHostnameKey(root.hostname)
  if (apexHost !== root.hostname.toLowerCase()) {
    candidates.push(
      `${root.protocol}//${apexHost}/sitemap.xml`,
      `${root.protocol}//${apexHost}/sitemap_index.xml`,
    )
  }

  return candidates
}

async function discoverViaSitemap(siteRoot: string, limit: number): Promise<string[]> {
  const candidates = buildSitemapCandidateUrls(siteRoot)

  const found: string[] = []
  const visited = new Set<string>()

  for (const sitemapUrl of candidates) {
    await collectPageUrlsFromSitemap({
      sitemapUrl,
      limit,
      pageUrls: found,
      visited,
    })
    if (found.length > 0) {
      break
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
