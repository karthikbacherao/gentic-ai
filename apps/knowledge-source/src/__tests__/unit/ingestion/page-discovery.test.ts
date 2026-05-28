import { afterEach, describe, expect, it, vi } from 'vitest'
import { discoverPageUrls } from '@/lib/ingestion/page-discovery'

describe(`page-discovery`, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.KNOWLEDGE_CRAWL_FULL_SITE_MAX
  })

  it(`discovers URLs from sitemap XML`, async () => {
    const sitemap = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/a</loc></url>
      <url><loc>https://example.com/b</loc></url>
    </urlset>`

    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `User-agent: *\nAllow: /` }
        }
        if (url.includes(`sitemap`)) {
          return { ok: true, text: async () => sitemap }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com`,
      crawlMode: `SITEMAP`,
      maxPages: 10,
    })

    expect(pages).toHaveLength(2)
    expect(pages[0]?.canonicalUrl).toBe(`https://example.com/a`)
  })

  it(`deduplicates and filters off-site URLs from firecrawl crawl`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `` }
        }
        if (url.endsWith(`/v1/crawl`) && init?.method === `POST`) {
          return {
            ok: true,
            json: async () => ({
              data: [
                { metadata: { sourceURL: `https://example.com/page` } },
                { metadata: { sourceURL: `https://example.com/page` } },
                { metadata: { sourceURL: `https://other.com/evil` } },
              ],
            }),
          }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com/`,
      crawlMode: `BASIC`,
      maxPages: 25,
    })

    expect(pages).toHaveLength(1)
    expect(pages[0]?.canonicalUrl).toBe(`https://example.com/page`)
  })

  it(`includes auth header while polling firecrawl crawl job`, async () => {
    process.env.FIRECRAWL_API_KEY = `test-firecrawl-token`

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes(`robots.txt`)) {
        return { ok: true, text: async () => `` }
      }
      if (url.endsWith(`/v1/crawl`) && init?.method === `POST`) {
        return {
          ok: true,
          json: async () => ({
            id: `crawl-job-123`,
            status: `processing`,
          }),
        }
      }
      if (url.endsWith(`/v1/crawl/crawl-job-123`)) {
        expect((init?.headers as Record<string, string>)?.Authorization).toBe(
          `Bearer test-firecrawl-token`,
        )
        return {
          ok: true,
          json: async () => ({
            status: `completed`,
            data: [{ metadata: { sourceURL: `https://example.com/a` } }],
          }),
        }
      }
      throw new Error(`unexpected fetch ${url}`)
    })
    vi.stubGlobal(`fetch`, fetchMock)

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com/`,
      crawlMode: `BASIC`,
      maxPages: 10,
    })

    expect(pages).toHaveLength(1)
    expect(pages[0]?.canonicalUrl).toBe(`https://example.com/a`)
  })
})
