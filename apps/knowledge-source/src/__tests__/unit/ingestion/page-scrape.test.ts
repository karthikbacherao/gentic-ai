import { afterEach, describe, expect, it, vi } from "vitest"
import { scrapePageToMarkdown } from "@/lib/ingestion/page-scrape"

describe("page-scrape", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.FIRECRAWL_API_KEY
  })

  it("returns immediate markdown when Firecrawl data is an array", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/v1/scrape")) {
          return {
            ok: true,
            json: async () => ({
              data: [{ markdown: "  # Hello world  " }],
            }),
          }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const markdown = await scrapePageToMarkdown("https://example.com")
    expect(markdown).toBe("# Hello world")
  })

  it("returns immediate markdown when Firecrawl data is an object", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/v1/scrape")) {
          return {
            ok: true,
            json: async () => ({
              data: { markdown: "  ## Object shape works  " },
            }),
          }
        }
        throw new Error(`unexpected fetch ${url}`)
      }),
    )

    const markdown = await scrapePageToMarkdown("https://example.com/object")
    expect(markdown).toBe("## Object shape works")
  })

  it("polls scrape job and accepts object-shaped markdown payload", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith("/v1/scrape")) {
        return {
          ok: true,
          json: async () => ({
            id: "job-123",
            status: "processing",
          }),
        }
      }
      if (url.endsWith("/v1/scrape/job-123")) {
        return {
          ok: true,
          json: async () => ({
            status: "completed",
            data: { markdown: "Polled markdown" },
          }),
        }
      }
      throw new Error(`unexpected fetch ${url}`)
    })
    vi.stubGlobal("fetch", fetchMock)

    const markdown = await scrapePageToMarkdown("https://example.com/polled")
    expect(markdown).toBe("Polled markdown")
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
