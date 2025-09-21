/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextRequest, NextResponse } from 'next/server'
import { scrapeUrl, isValidUrl } from '@/lib/services/scraper'
import { runBrowserAgent, type BrowserAgentMode } from '@/lib/services/browser-agent'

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
      const content = await runBrowserAgent({ url, mode: 'summary', headers: browserHeaders })
      return NextResponse.json({ success: true, mode: 'summary', content })
    }

    if (resolvedMode === 'full_markdown') {
      const content = await runBrowserAgent({ url, mode: 'full_markdown', headers: browserHeaders })
      return NextResponse.json({ success: true, mode: 'full_markdown', content })
    }

    if (resolvedMode === 'qa') {
      if (!question) {
        return NextResponse.json({ success: false, error: 'question is required for qa mode' }, { status: 400 })
      }
      const content = await runBrowserAgent({ url, mode: 'qa', question, headers: browserHeaders })
      return NextResponse.json({ success: true, mode: 'qa', question, content })
    }

    return NextResponse.json({ success: false, error: 'Unsupported mode' }, { status: 400 })
  } catch (error) {
    console.error('Scraper API error:', error)
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'

