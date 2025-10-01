import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createEmbeddingsBatch, isValidForEmbedding } from '@/lib/services/embeddings';
import { upsertDocuments } from '@/lib/supabase';
import { getIndexingConfig } from '@/lib/services/indexing-config';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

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

async function firecrawlDirectScrape(targetUrl: string): Promise<string> {
  const base = (process.env.FIRECRAWL_BASE_URL || 'http://localhost:3002').replace(/\/$/, '')
  // Allow self-signed certs for localhost https, ngrok, or if explicitly enabled
  if (base.startsWith('https://') && ((process.env.FIRECRAWL_INSECURE_SSL || '').toLowerCase() === 'true' || base.includes('localhost') || base.includes('ngrok'))) {
    // eslint-disable-next-line no-process-env
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
    console.log('[process-single-url] Disabled TLS verification for Firecrawl direct (ngrok/localhost detected)')
  }
  try {
    console.log(`[process-single-url] Attempting Firecrawl direct scrape: ${base}/v1/scrape`)
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60*1000) // timeout
    
    const start = await fetch(`${base}/v1/scrape`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.FIRECRAWL_API_KEY ? { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}` } : {}),
      },
      body: JSON.stringify({ url: targetUrl, formats: ['markdown'] }),
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)
  if (!start.ok) {
    const t = await start.text()
    throw new Error(`Firecrawl direct scrape start failed: ${start.status} ${t}`)
  }
  const startJson = await start.json()
  if (Array.isArray(startJson?.data)) {
    const first = startJson.data[0]
    return (first?.markdown as string) || ''
  }
  const jobId: string | undefined = startJson?.id
  if (!jobId) throw new Error('Firecrawl direct scrape returned no data and no job id')
  const begin = Date.now()
  const maxMs = 120_000
  const intervalMs = 1500
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (Date.now() - begin > maxMs) throw new Error(`Firecrawl direct scrape timed out after ${maxMs}ms for ${jobId}`)
    const r = await fetch(`${base}/v1/scrape/${jobId}`)
    if (!r.ok) {
      const tt = await r.text()
      throw new Error(`Firecrawl direct scrape poll failed: ${r.status} ${tt}`)
    }
    const j = await r.json()
    if (j?.status === 'completed' && Array.isArray(j?.data)) {
      const first = j.data[0]
      return (first?.markdown as string) || ''
    }
    if (j?.status === 'failed') throw new Error(`Firecrawl direct job failed for ${jobId}`)
    await new Promise(res => setTimeout(res, intervalMs))
  }
  } catch (error) {
    console.error('[process-single-url] Firecrawl direct scrape failed:', error)
    throw error
  }
}

async function fetchViaScraperApi(targetUrl: string): Promise<{ content: string; metadata: { title?: string; description?: string; url: string; scrapedAt: string } }> {
  const base = (process.env.KNOWLEDGE_SOURCE_BASE_URL || process.env.KNOWLEDGE_SERVICE_BASE_URL || 'http://localhost:3001').replace(/\/$/, '')
  const endpoint = `${base}/api/scraper`
  
  try {
    // Add timeout and better error handling
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60*1000) // timeout
    
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: targetUrl, mode: 'full_markdown' }),
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)
    
    if (!res.ok) {
      throw new Error(`Scraper API error: ${res.status}`)
    }
    const data = await res.json()
    if (!data.success) {
      throw new Error(`Scraper API failed: ${data.error || 'Unknown error'}`)
    }
    let content: string = data.content || ''
    if (!isContentValid(content)) {
      console.warn('[process-single-url] Scraper content invalid, using Firecrawl direct fallback')
      content = await firecrawlDirectScrape(targetUrl)
    }
    return {
      content,
      metadata: {
        title: data.metadata?.title,
        description: data.metadata?.description,
        url: targetUrl,
        scrapedAt: new Date().toISOString(),
      },
    }
  } catch (err) {
    console.warn('[process-single-url] Scraper API failed, using Firecrawl direct fallback', err)
    
    // If it's a network error (like ECONNRESET), try Firecrawl direct immediately
    if (err instanceof Error && (err.message.includes('ECONNRESET') || err.message.includes('fetch failed'))) {
      console.log('[process-single-url] Network error detected, skipping scraper API and using Firecrawl direct')
    }
    
    const content = await firecrawlDirectScrape(targetUrl)
    return {
      content,
      metadata: {
        url: targetUrl,
        scrapedAt: new Date().toISOString(),
      },
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { urlId, url, tenantId } = await request.json();

    if (!urlId || !url || !tenantId) {
      return NextResponse.json(
        { error: 'Missing required fields: urlId, url, tenantId' },
        { status: 400 }
      );
    }

    console.log(`Processing URL: ${url}`);

    // Step 1: Update URL status to PROCESSING
    await db.askbDiscoveredUrl.update({
      where: { id: urlId },
      data: { status: 'PROCESSING' }
    });

    // Step 2: Scrape the URL content via internal scraper API (full_markdown)
    const scrapeResult = await fetchViaScraperApi(url);
    const scrapeWordCount = scrapeResult.content.trim().split(/\s+/).length;
    console.log(`[process-single-url] Scrape stats | chars=${scrapeResult.content.length} words=${scrapeWordCount}`);

    if (!scrapeResult.content || scrapeResult.content.trim().length === 0) {
      throw new Error('No content found in scraped URL');
    }

    // Step 3: Get indexing configuration
    const indexingConfig = await getIndexingConfig(tenantId);

    // Step 4: Split content into chunks using configured parameters
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: indexingConfig.chunkSize,
      chunkOverlap: indexingConfig.chunkOverlap,
      separators: indexingConfig.separators
    });

    console.log('scrape result');
    console.log(scrapeResult);
    const splitTexts = await textSplitter.splitText(scrapeResult.content);

    console.log(indexingConfig);
    // Raw chunk word count stats (before filtering)
    if (splitTexts.length > 0) {
      const wordCounts = splitTexts.map(c => c.trim().length ? c.trim().split(/\s+/).length : 0);
      const wordsTotal = wordCounts.reduce((a,b)=>a+b,0);
      const wordsMin = Math.min(...wordCounts);
      const wordsMax = Math.max(...wordCounts);
      const wordsAvg = Math.round(wordsTotal / splitTexts.length);
      console.log(`[process-single-url] Raw chunks | count=${splitTexts.length} wordsTotal=${wordsTotal} min=${wordsMin} avg=${wordsAvg} max=${wordsMax}`);
      console.log(`[process-single-url] Alignment (raw) | scrapeWords=${scrapeWordCount} rawChunkWords=${wordsTotal}`);
    }

    // Step 5: Apply content filtering based on configuration
    let chunks = splitTexts.filter(chunk => {
      // Apply length filters
      console.log(`chunk length = ${chunk.length}`);
      if (chunk.length < indexingConfig.minChunkLength) {
        console.log(`Chunk too short: ${chunk.length} < ${indexingConfig.minChunkLength}`);
        return false;
      }
      if (chunk.length > indexingConfig.maxChunkLength) {
        console.log(`Chunk too long: ${chunk.length} > ${indexingConfig.maxChunkLength}`);
        return false;
      }
      
      // Apply word count filters
      const wordCount = chunk.split(/\s+/).length;
      if (wordCount < indexingConfig.minWordCount) {
        console.log(`Too few words: ${wordCount} < ${indexingConfig.minWordCount}`);
        return false;
      }
      if (wordCount > indexingConfig.maxWordCount) {
        console.log(`Too many words: ${wordCount} > ${indexingConfig.maxWordCount}`);
        return false;
      }
      
      // Apply embedding validation
      const isValid = isValidForEmbedding(chunk);
      if (!isValid) {
        console.log('Failed embedding validation');
        return false;
      }
      return true;
    });

    console.log(chunks);
    // Final chunk word count stats (after filtering)
    if (chunks.length > 0) {
      const finalWordCounts = chunks.map(c => c.trim().length ? c.trim().split(/\s+/).length : 0);
      const finalWordsTotal = finalWordCounts.reduce((a,b)=>a+b,0);
      const finalWordsMin = Math.min(...finalWordCounts);
      const finalWordsMax = Math.max(...finalWordCounts);
      const finalWordsAvg = Math.round(finalWordsTotal / chunks.length);
      console.log(`[process-single-url] Final chunks | count=${chunks.length} wordsTotal=${finalWordsTotal} min=${finalWordsMin} avg=${finalWordsAvg} max=${finalWordsMax}`);
      console.log(`[process-single-url] Alignment (final) | scrapeWords=${scrapeWordCount} finalChunkWords=${finalWordsTotal}`);
    }

    // Remove empty chunks if configured
    if (indexingConfig.removeEmptyChunks) {
      chunks = chunks.filter(chunk => chunk.trim().length > 0);
    }

    // Remove duplicate chunks if configured
    if (indexingConfig.removeDuplicateChunks) {
      const uniqueChunks = new Set(chunks);
      chunks = Array.from(uniqueChunks);
    }

    if (chunks.length === 0) {
      throw new Error('No valid chunks created from content');
    }

    // Step 6: Create embeddings for all chunks
    const embeddings = await createEmbeddingsBatch(chunks);
    console.log(embeddings);
    if (embeddings.length !== chunks.length) {
      throw new Error('Mismatch between chunks and embeddings count');
    }

    // Step 7: Get website ID for the URL
    const urlRecord = await db.askbDiscoveredUrl.findUnique({
      where: { id: urlId },
      select: { websiteId: true }
    });

    if (!urlRecord) {
      throw new Error('URL record not found');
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
    }));

    // Step 9: Upsert documents to Supabase
    await upsertDocuments(documents);

    // Step 10: Update URL status to INDEXED
    await db.askbDiscoveredUrl.update({
      where: { id: urlId },
      data: { 
        status: 'INDEXED',
        lastIndexed: new Date()
      }
    });

    console.log(`Successfully processed URL: ${url} with ${chunks.length} chunks`);

    return NextResponse.json({
      success: true,
      message: `Successfully processed URL: ${url} with ${chunks.length} chunks`,
      url,
      chunksCount: chunks.length,
      scrapeWordCount,
    });
  } catch (error) {
    console.error(`Error processing URL:`, error);

    // Update URL status to ERROR
    const { urlId } = await request.json();
    if (urlId) {
      await db.askbDiscoveredUrl.update({
        where: { id: urlId },
        data: { status: 'ERROR' }
      });
    }

    return NextResponse.json(
      { 
        error: 'Failed to process URL', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
