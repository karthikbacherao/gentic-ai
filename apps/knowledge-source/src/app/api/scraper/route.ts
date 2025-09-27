/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextRequest, NextResponse } from 'next/server'
import { scrapeUrl, isValidUrl } from '@/lib/services/scraper'
import { runBrowserAgent, type BrowserAgentMode } from '@/lib/services/browser-agent'

// Firecrawl fallback base and helpers
const FIRECRAWL_BASE = (process.env.FIRECRAWL_BASE_URL || 'http://localhost:3002').replace(/\/$/, '')
const FIRECRAWL_INSECURE_SSL = (process.env.FIRECRAWL_INSECURE_SSL || '').toLowerCase() === 'true'

async function firecrawlScrape(url: string): Promise<string> {
  // Allow self-signed certs locally if using https and explicitly enabled or localhost
  if (FIRECRAWL_BASE.startsWith('https://') && (FIRECRAWL_INSECURE_SSL || FIRECRAWL_BASE.includes('localhost'))) {
    // eslint-disable-next-line no-process-env
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  }

  // Kick off scrape (prefer /v1/scrape, fallback to /v1/crawl if missing id)
  const startResp = await fetch(`${FIRECRAWL_BASE}/v1/scrape`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.FIRECRAWL_API_KEY ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      url,
      formats: ['markdown'],
    }),
  })
  if (!startResp.ok) {
    const text = await startResp.text()
    throw new Error(`Firecrawl scrape start failed: ${startResp.status} ${text}`)
  }
  const startJson = await startResp.json()

  // If immediate data returned
  if (Array.isArray(startJson?.data)) {
    const first = startJson.data[0]
    return (first?.markdown as string) || ''
  }

  // Otherwise poll job id
  const jobId: string | undefined = startJson?.id
  if (!jobId) {
    // Some deployments may not support /v1/scrape; try /v1/crawl as fallback
    const crawlStart = await fetch(`${FIRECRAWL_BASE}/v1/crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.FIRECRAWL_API_KEY ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` } : {}),
      },
      body: JSON.stringify({ url, limit: 50, scrapeOptions: { formats: ['markdown'] } }),
    })
    if (!crawlStart.ok) {
      const t = await crawlStart.text()
      throw new Error(`Firecrawl crawl start failed: ${crawlStart.status} ${t}`)
    }
    const crawlJson = await crawlStart.json()
    if (!crawlJson?.id) {
      throw new Error('Firecrawl scrape returned no data and no job id')
    }
    // Poll crawl job below using this id
    return await pollCrawlForMarkdown(crawlJson.id as string)
  }

  const start = Date.now()
  const maxMs = 120_000
  const intervalMs = 1500
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (Date.now() - start > maxMs) throw new Error(`Firecrawl scrape timed out after ${maxMs}ms for ${jobId}`)
    const r = await fetch(`${FIRECRAWL_BASE}/v1/scrape/${jobId}`)
    if (!r.ok) {
      const t = await r.text()
      throw new Error(`Firecrawl scrape poll failed: ${r.status} ${t}`)
    }
    const j = await r.json()
    if (j?.status === 'completed' && Array.isArray(j?.data)) {
      const first = j.data[0]
      return (first?.markdown as string) || ''
    }
    if (j?.status === 'failed') throw new Error(`Firecrawl scrape job failed for ${jobId}`)
    await new Promise(res => setTimeout(res, intervalMs))
  }
}

async function pollCrawlForMarkdown(jobId: string): Promise<string> {
  const start = Date.now()
  const maxMs = 180_000
  const intervalMs = 1500
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (Date.now() - start > maxMs) throw new Error(`Firecrawl crawl timed out after ${maxMs}ms for ${jobId}`)
    const r = await fetch(`${FIRECRAWL_BASE}/v1/crawl/${jobId}`)
    if (!r.ok) {
      const t = await r.text()
      throw new Error(`Firecrawl crawl poll failed: ${r.status} ${t}`)
    }
    const j = await r.json()
    if (j?.status === 'completed' && Array.isArray(j?.data)) {
      // Concatenate markdown from pages if present
      const parts = j.data
        .map((p: any) => (p?.markdown as string) || (p?.content as string) || '')
        .filter((s: string) => s && s.trim().length > 0)
      return parts.join('\n\n')
    }
    if (j?.status === 'failed') throw new Error(`Firecrawl crawl job failed for ${jobId}`)
    await new Promise(res => setTimeout(res, intervalMs))
  }
}

function isContentValid(content: string | null | undefined): boolean {
  if (!content) return false
  const text = String(content).trim()
  if (text.length < 200) return false
  const lower = text.toLowerCase()
  const errorIndicators = [
    'access denied',
    'forbidden',
    'not authorized',
    'error',
    'captcha',
    'cloudflare',
    'bot detection',
    'request blocked',
    'temporarily unavailable'
  ]
  if (errorIndicators.some(k => lower.includes(k))) return false
  return true
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, mode, question } = body as { url?: string; mode?: BrowserAgentMode; question?: string }

    if (!url || !isValidUrl(url)) {
      return NextResponse.json({ success: false, error: 'Invalid or missing url' }, { status: 400 })
    }

    // Default mode: summary
    const resolvedMode: BrowserAgentMode = (mode || 'summary') as BrowserAgentMode

    const browserHeaders = {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'Accept-Language': 'en-US,en;q=0.5',
      Referer: 'https://www.google.com/',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'cross-site',
      'Upgrade-Insecure-Requests': '1',
      "User-Agent": "GenticBot/1.0 (+https://www.gentic.in/bot) Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
      'sec-ch-ua': '"Chromium";v="129", "Google Chrome";v="129", "Not=A?Brand";v="24"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
    } as Record<string, string>

    if (resolvedMode === 'summary') {
      try {
        let content = await runBrowserAgent({ url, mode: 'summary', headers: browserHeaders })
        if (!isContentValid(content)) {
          console.warn('[Scraper] summary content invalid, using Firecrawl fallback')
          content = await firecrawlScrape(url)
        }
        return NextResponse.json({ success: true, mode: 'summary', content })
      } catch (err) {
        console.warn('[Scraper] summary mode primary failed, using Firecrawl fallback', err)
        const content = await firecrawlScrape(url)
        return NextResponse.json({ success: true, mode: 'summary', content })
      }
    }

    if (resolvedMode === 'full_markdown') {
      try {
        let content = await runBrowserAgent({ url, mode: 'full_markdown', headers: browserHeaders })
        if (!isContentValid(content)) {
          console.warn('[Scraper] full_markdown content invalid, using Firecrawl fallback')
          content = await firecrawlScrape(url)
        }
        console.log(content);
        console.log(content.length)
        return NextResponse.json({ success: true, mode: 'full_markdown', content })
      } catch (err) {
        console.warn('[Scraper] full_markdown primary failed, using Firecrawl fallback', err)
        const content = await firecrawlScrape(url)
        console.log(content)
        console.log(content.length)
        return NextResponse.json({ success: true, mode: 'full_markdown', content })
      }
    }

    if (resolvedMode === 'qa') {
      if (!question) {
        return NextResponse.json({ success: false, error: 'question is required for qa mode' }, { status: 400 })
      }
      try {
        let content = await runBrowserAgent({ url, mode: 'qa', question, headers: browserHeaders })
        if (!isContentValid(content)) {
          console.warn('[Scraper] qa content invalid, using Firecrawl fallback')
          content = await firecrawlScrape(url)
        }
        return NextResponse.json({ success: true, mode: 'qa', question, content })
      } catch (err) {
        console.warn('[Scraper] qa mode primary failed, using Firecrawl fallback', err)
        const content = await firecrawlScrape(url)
        return NextResponse.json({ success: true, mode: 'qa', question, content })
      }
    }

    return NextResponse.json({ success: false, error: 'Unsupported mode' }, { status: 400 })
  } catch (error) {
    console.error('Scraper API error:', error)
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

