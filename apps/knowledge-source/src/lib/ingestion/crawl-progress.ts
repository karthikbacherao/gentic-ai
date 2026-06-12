/**
 * Tracks per-page completion on site crawl checkpoints and parent job status.
 */

import { db } from '@/lib/db'

type DiscoveredUrlEntry = {
  url: string
  canonicalUrl: string
  pageJobId?: string
  status?: string
}

export type RecordCrawlPageCompletionResult = {
  recorded: boolean
  pagesCompleted?: number
  pagesQueued?: number
  parentCompleted?: boolean
}

/**
 * Increments crawl checkpoint progress when a child page ingest job finishes.
 * Idempotent per pageJobId.
 */
export async function recordCrawlPageJobCompletion(input: {
  tenantId: string
  pageJobId: string
}): Promise<RecordCrawlPageCompletionResult> {
  const client = db as any
  const pageJob = await client.askbIngestJob.findFirst({
    where: {
      id: input.pageJobId,
      tenantId: input.tenantId,
      jobType: `INGEST_PAGE`,
    },
  })
  if (!pageJob?.parentJobId) {
    return { recorded: false }
  }

  const parent = await client.askbIngestJob.findFirst({
    where: {
      id: pageJob.parentJobId,
      tenantId: input.tenantId,
      jobType: `INGEST_SITE_CRAWL`,
    },
  })
  if (!parent) {
    return { recorded: false }
  }

  const checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
    where: { parentJobId: parent.id },
  })
  if (!checkpoint) {
    return { recorded: false }
  }

  const discoveredUrls = Array.isArray(checkpoint.discoveredUrls)
    ? (checkpoint.discoveredUrls as DiscoveredUrlEntry[])
    : []

  let alreadyCompleted = false
  const updatedUrls = discoveredUrls.map((entry) => {
    if (entry.pageJobId !== input.pageJobId) {
      return entry
    }
    if (entry.status === `completed`) {
      alreadyCompleted = true
    }
    return { ...entry, status: `completed` }
  })

  if (alreadyCompleted) {
    return {
      recorded: false,
      pagesCompleted: checkpoint.pagesCompleted ?? 0,
      pagesQueued: checkpoint.pagesQueued ?? 0,
      parentCompleted: parent.status === `COMPLETED`,
    }
  }

  const pagesCompleted = (checkpoint.pagesCompleted ?? 0) + 1
  const pagesQueued = checkpoint.pagesQueued ?? 0
  const allDone = pagesQueued === 0 || pagesCompleted >= pagesQueued

  await client.askbIngestCrawlCheckpoint.update({
    where: { parentJobId: parent.id },
    data: {
      discoveredUrls: updatedUrls,
      pagesCompleted,
      ...(allDone ? { status: `complete` } : { status: `ingesting` }),
    },
  })

  const parentPayload =
    typeof parent.payload === `object` && parent.payload
      ? (parent.payload as Record<string, unknown>)
      : {}

  await client.askbIngestJob.update({
    where: { id: parent.id },
    data: {
      status: allDone ? `COMPLETED` : `RUNNING`,
      completedAt: allDone ? new Date() : null,
      payload: {
        ...parentPayload,
        pagesCompleted,
        pagesQueued,
        stage: allDone ? `crawl_complete` : `ingesting_pages`,
      },
    },
  })

  return {
    recorded: true,
    pagesCompleted,
    pagesQueued,
    parentCompleted: allDone,
  }
}
