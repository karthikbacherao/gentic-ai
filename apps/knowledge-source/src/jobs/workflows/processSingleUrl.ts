import { task } from '@trigger.dev/sdk/v3'
import { db } from '@/lib/db'
// import { scrapeUrl } from '@/lib/services/scraper'
import { createEmbeddingsBatch, isValidForEmbedding } from '@/lib/services/embeddings'
import { upsertDocuments } from '@/lib/supabase'
import { getIndexingConfig } from '@/lib/services/indexing-config'
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'

export const processSingleUrl = task({
  id: 'process-single-url',
  run: async (payload: {
    urlId: string
    url: string
    tenantId: string
  }) => {
    const { urlId, url, tenantId } = payload

    console.log(`Processing URL: ${url}`)

    try {
      // Step 1: Update URL status to PROCESSING
      await db.askbDiscoveredUrl.update({
        where: { id: urlId },
        data: { status: 'PROCESSING' }
      })

      // Step 2: Scrape the URL content via internal scraper API (full_markdown)
      const scrapeResult = await fetchViaScraperApi(url)

      if (!scrapeResult.content || scrapeResult.content.trim().length === 0) {
        throw new Error('No content found in scraped URL')
      }

      // Step 3: Get indexing configuration
      const indexingConfig = await getIndexingConfig(tenantId)

      // Step 4: Split content into chunks using configured parameters
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: indexingConfig.chunkSize,
        chunkOverlap: indexingConfig.chunkOverlap,
        separators: indexingConfig.separators
      })

      const splitTexts = await textSplitter.splitText(scrapeResult.content)

      // Step 5: Apply content filtering based on configuration
      let chunks = splitTexts.filter(chunk => {
        // Apply length filters
        if (chunk.length < indexingConfig.minChunkLength) return false
        if (chunk.length > indexingConfig.maxChunkLength) return false
        
        // Apply word count filters
        const wordCount = chunk.split(/\s+/).length
        if (wordCount < indexingConfig.minWordCount) return false
        if (wordCount > indexingConfig.maxWordCount) return false
        
        // Apply embedding validation
        return isValidForEmbedding(chunk)
      })

      // Remove empty chunks if configured
      if (indexingConfig.removeEmptyChunks) {
        chunks = chunks.filter(chunk => chunk.trim().length > 0)
      }

      // Remove duplicate chunks if configured
      if (indexingConfig.removeDuplicateChunks) {
        const uniqueChunks = new Set(chunks)
        chunks = Array.from(uniqueChunks)
      }

      if (chunks.length === 0) {
        throw new Error('No valid chunks created from content')
      }

      // Step 6: Create embeddings for all chunks
      const embeddings = await createEmbeddingsBatch(chunks)
      console.log(embeddings)
      if (embeddings.length !== chunks.length) {
        throw new Error('Mismatch between chunks and embeddings count')
      }

      // Step 7: Get website ID for the URL
      const urlRecord = await db.askbDiscoveredUrl.findUnique({
        where: { id: urlId },
        select: { websiteId: true }
      })

      if (!urlRecord) {
        throw new Error('URL record not found')
      }

      // Step 8: Prepare documents for upsert
      const documents = chunks.map((chunk, index) => ({
        content: chunk,
        embedding: embeddings[index].embedding,
        metadata: {
          chunkIndex: index,
          totalChunks: chunks.length,
          sourceUrl: url,
          title: scrapeResult.metadata.title,
          description: scrapeResult.metadata.description,
          scrapedAt: scrapeResult.metadata.scrapedAt,
          provider: embeddings[index].provider
        },
        tenantId,
        urlId,
        websiteId: urlRecord.websiteId as unknown as string,
        provider: embeddings[index].provider
      }))

      // Step 9: Upsert documents to Supabase
      await upsertDocuments(documents)

      // Step 10: Update URL status to INDEXED
      await db.askbDiscoveredUrl.update({
        where: { id: urlId },
        data: { 
          status: 'INDEXED',
          lastIndexed: new Date()
        }
      })

      console.log(`Successfully processed URL: ${url} with ${chunks.length} chunks`)
    } catch (error) {
      console.error(`Error processing URL ${url}:`, error)

      // Update URL status to ERROR
      await db.askbDiscoveredUrl.update({
        where: { id: urlId },
        data: { status: 'ERROR' }
      })

      throw error
    }
  },
})

async function fetchViaScraperApi(targetUrl: string): Promise<{ content: string; metadata: { title?: string; description?: string; url: string; scrapedAt: string } }> {
  const base = process.env.KNOWLEDGE_SERVICE_BASE_URL || 'http://localhost:3001'
  const endpoint = `${base}/api/scraper`
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: targetUrl, mode: 'full_markdown' }),
  })
  if (!res.ok) {
    throw new Error(`Scraper API error: ${res.status}`)
  }
  const data = await res.json()
  if (!data.success) {
    throw new Error(`Scraper API failed: ${data.error || 'Unknown error'}`)
  }
  return {
    content: data.content || '',
    metadata: {
      title: data.metadata?.title,
      description: data.metadata?.description,
      url: targetUrl,
      scrapedAt: new Date().toISOString(),
    },
  }
}
