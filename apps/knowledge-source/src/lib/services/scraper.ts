/**
 * Scraper service for interacting with the gentic.in scrape-page API
 */

const GENTIC_SCRAPER_URL = process.env.GENTIC_SCRAPER_URL || 'https://gentic.in/scrape-page'

export interface ScrapeResult {
  content: string
  metadata: {
    title?: string
    description?: string
    url: string
    scrapedAt: string
  }
}

/**
 * Scrapes a single URL using the gentic.in API
 * @param url - The URL to scrape
 * @returns Promise containing the scraped content and metadata
 */
export async function scrapeUrl(url: string): Promise<ScrapeResult> {
  try {
    const response = await fetch(GENTIC_SCRAPER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: url
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to scrape URL')
    }

    return {
      content: data.content || '',
      metadata: {
        title: data.metadata?.title,
        description: data.metadata?.description,
        url: url,
        scrapedAt: new Date().toISOString()
      }
    }
  } catch (error) {
    console.error('Error scraping URL:', error)
    throw new Error(`Failed to scrape URL ${url}: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Validates if a URL is scrapable (basic validation)
 * @param url - The URL to validate
 * @returns boolean indicating if the URL is valid for scraping
 */
export function isValidUrl(url: string): boolean {
  try {
    const urlObj = new URL(url)
    return ['http:', 'https:'].includes(urlObj.protocol)
  } catch {
    return false
  }
}
