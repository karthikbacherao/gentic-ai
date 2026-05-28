/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/page-scrape
 *
 * Scrape a single page URL to markdown (I3 / Firecrawl).
 */

const FIRECRAWL_BASE = (process.env.FIRECRAWL_BASE_URL || `http://localhost:3002`).replace(
  /\/+$/,
  ``,
)

function allowInsecureTls(): void {
  if (
    FIRECRAWL_BASE.startsWith(`https://`) &&
    ((process.env.FIRECRAWL_INSECURE_SSL || ``).toLowerCase() === `true` ||
      FIRECRAWL_BASE.includes(`localhost`) ||
      FIRECRAWL_BASE.includes(`ngrok`))
  ) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = `0`
  }
}

/**
 * Scrapes one URL via Firecrawl and returns markdown text.
 */
export async function scrapePageToMarkdown(targetUrl: string): Promise<string> {
  allowInsecureTls()

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60_000)

  const start = await fetch(`${FIRECRAWL_BASE}/v1/scrape`, {
    method: `POST`,
    headers: {
      'Content-Type': `application/json`,
      ...(process.env.FIRECRAWL_API_KEY
        ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({ url: targetUrl, formats: [`markdown`] }),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeoutId))

  if (!start.ok) {
    const t = await start.text()
    throw new Error(`Firecrawl scrape failed: ${start.status} ${t}`)
  }

  const startJson = (await start.json()) as {
    data?:
      | { markdown?: string }
      | Array<{ markdown?: string }>
    id?: string
    status?: string
  }
  const immediateMarkdown = extractMarkdownFromFirecrawlData(startJson?.data)
  if (immediateMarkdown) {
    return immediateMarkdown
  }

  const jobId = startJson?.id
  if (!jobId) {
    throw new Error(`Firecrawl scrape returned no markdown`)
  }

  const begin = Date.now()
  const maxMs = 120_000
  const intervalMs = 1500

  while (Date.now() - begin < maxMs) {
    const r = await fetch(`${FIRECRAWL_BASE}/v1/scrape/${jobId}`)
    if (!r.ok) {
      throw new Error(`Firecrawl scrape poll failed: ${r.status}`)
    }
    const j = (await r.json()) as {
      status?: string
      data?:
        | { markdown?: string }
        | Array<{ markdown?: string }>
    }
    const polledMarkdown = extractMarkdownFromFirecrawlData(j?.data)
    if (j?.status === `completed` && polledMarkdown) {
      return polledMarkdown
    }
    if (j?.status === `failed`) {
      throw new Error(`Firecrawl scrape job failed`)
    }
    await new Promise((res) => setTimeout(res, intervalMs))
  }

  throw new Error(`Firecrawl scrape timed out`)
}

function extractMarkdownFromFirecrawlData(
  data:
    | { markdown?: string }
    | Array<{ markdown?: string }>
    | undefined,
): string | null {
  if (!data) {
    return null
  }
  if (Array.isArray(data)) {
    return data[0]?.markdown?.trim() || null
  }
  return data.markdown?.trim() || null
}
