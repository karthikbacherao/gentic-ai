import { afterEach, describe, expect, it, vi } from 'vitest'
import { discoverPageUrls } from '@/lib/ingestion/page-discovery'

describe(`page-discovery`, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.KNOWLEDGE_CRAWL_FULL_SITE_MAX
  })

  it(`accepts apex sitemap URLs when site root uses www`, async () => {
    const sitemapIndex = `<?xml version="1.0"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://supabase.com/sitemap_www.xml</loc></sitemap>
</sitemapindex>`
    const sitemapPages = `<?xml version="1.0"?><urlset>
      <url><loc>https://supabase.com/pricing</loc></url>
      <url><loc>https://supabase.com/docs</loc></url>
    </urlset>`

    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `User-agent: *\nAllow: /` }
        }
        if (url.endsWith(`/sitemap.xml`)) {
          return { ok: true, text: async () => sitemapIndex }
        }
        if (url.endsWith(`/sitemap_www.xml`)) {
          return { ok: true, text: async () => sitemapPages }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://www.supabase.com`,
      crawlMode: `SITEMAP`,
      maxPages: 10,
    })

    expect(pages).toHaveLength(2)
    expect(pages.map((p) => p.canonicalUrl)).toEqual([
      `https://www.supabase.com/pricing`,
      `https://www.supabase.com/docs`,
    ])
  })

  it(`discovers URLs from urlset that lists child sitemap XML files`, async () => {
    const rootSitemap = `<?xml version="1.0"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/sitemap-product.xml</loc></url>
  <url><loc>https://example.com/sitemap-category.xml</loc></url>
</urlset>`
    const productSitemap = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/products/a</loc></url>
      <url><loc>https://example.com/products/b</loc></url>
    </urlset>`
    const categorySitemap = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/categories/c</loc></url>
    </urlset>`

    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `User-agent: *\nAllow: /` }
        }
        if (url.endsWith(`/sitemap.xml`)) {
          return { ok: true, text: async () => rootSitemap }
        }
        if (url.endsWith(`/sitemap-product.xml`)) {
          return { ok: true, text: async () => productSitemap }
        }
        if (url.endsWith(`/sitemap-category.xml`)) {
          return { ok: true, text: async () => categorySitemap }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com`,
      crawlMode: `SITEMAP`,
      maxPages: 10,
    })

    expect(pages).toHaveLength(3)
    expect(pages.map((p) => p.canonicalUrl)).toEqual([
      `https://example.com/products/a`,
      `https://example.com/products/b`,
      `https://example.com/categories/c`,
    ])
  })

  it(`discovers URLs from nested sitemap index`, async () => {
    const sitemapIndex = `<?xml version="1.0"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://example.com/sitemap-pages-1.xml</loc></sitemap>
  <sitemap><loc>https://example.com/sitemap-pages-2.xml</loc></sitemap>
</sitemapindex>`
    const sitemapPages1 = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/a</loc></url>
      <url><loc>https://example.com/b</loc></url>
    </urlset>`
    const sitemapPages2 = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/c</loc></url>
    </urlset>`

    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `User-agent: *\nAllow: /` }
        }
        if (url.endsWith(`/sitemap.xml`)) {
          return { ok: true, text: async () => sitemapIndex }
        }
        if (url.endsWith(`/sitemap-pages-1.xml`)) {
          return { ok: true, text: async () => sitemapPages1 }
        }
        if (url.endsWith(`/sitemap-pages-2.xml`)) {
          return { ok: true, text: async () => sitemapPages2 }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com`,
      crawlMode: `SITEMAP`,
      maxPages: 10,
    })

    expect(pages).toHaveLength(3)
    expect(pages.map((p) => p.canonicalUrl)).toEqual([
      `https://example.com/a`,
      `https://example.com/b`,
      `https://example.com/c`,
    ])
  })

  it(`respects maxPages across nested sitemaps`, async () => {
    const sitemapIndex = `<?xml version="1.0"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://example.com/sitemap-pages.xml</loc></sitemap>
</sitemapindex>`
    const sitemapPages = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/a</loc></url>
      <url><loc>https://example.com/b</loc></url>
      <url><loc>https://example.com/c</loc></url>
    </urlset>`

    vi.stubGlobal(
      `fetch`,
      vi.fn(async (url: string) => {
        if (url.includes(`robots.txt`)) {
          return { ok: true, text: async () => `User-agent: *\nAllow: /` }
        }
        if (url.endsWith(`/sitemap.xml`)) {
          return { ok: true, text: async () => sitemapIndex }
        }
        if (url.endsWith(`/sitemap-pages.xml`)) {
          return { ok: true, text: async () => sitemapPages }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const pages = await discoverPageUrls({
      siteRootUrl: `https://example.com`,
      crawlMode: `SITEMAP`,
      maxPages: 2,
    })

    expect(pages).toHaveLength(2)
    expect(pages.map((p) => p.canonicalUrl)).toEqual([
      `https://example.com/a`,
      `https://example.com/b`,
    ])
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
