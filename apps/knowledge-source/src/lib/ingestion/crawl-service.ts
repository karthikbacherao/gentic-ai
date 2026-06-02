/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/crawl-service
 *
 * I3 site crawl orchestration: discovery, checkpoints, page fan-out.
 */

import { randomUUID } from 'node:crypto'
import { db } from '@/lib/db'
import type { CrawlMode } from '@/lib/ingestion/crawl-config'
import { discoverPageUrls } from '@/lib/ingestion/page-discovery'
import {
  buildCrawlIngestIdempotencyKey,
  buildPageIngestIdempotencyKey,
  createIngestJob,
} from '@/lib/ingestion/ingest-job-repository'
import { startKnowledgeWorkflowInstance } from '@/lib/wm/knowledge-workflow-manager-client'
import {
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION,
} from '@repo/lib/gentic/wm'
import { startPageIngestWorkflowForJob } from '@/lib/wm/ingest-wm-orchestration'
import { reconcileSiteCrawlWmAfterFanOut } from '@/lib/wm/site-crawl-wm-reconcile'

export type StartSiteCrawlInput = {
  tenantId: string
  userId: string
  siteRootUrl: string
  crawlMode: CrawlMode
  maxPages?: number | null
  sourceBindingId?: string | null
  knowledgeCollectionId?: string | null
  startWm?: boolean
  autoAdvance?: boolean
}

export type AdvanceSiteCrawlPipelineResult = {
  stage: string
  discoveredCount: number
  pagesQueued: number
  ranDiscover: boolean
  ranFanOut: boolean
}

/**
 * Creates parent `INGEST_SITE_CRAWL` job + checkpoint and optionally starts WM.
 */
export async function startSiteCrawl(input: StartSiteCrawlInput) {
  const client = db as any
  const correlationId = randomUUID()
  const idempotencyKey = buildCrawlIngestIdempotencyKey(
    input.tenantId,
    input.siteRootUrl,
    input.crawlMode,
  )

  const { job, created } = await createIngestJob({
    tenantId: input.tenantId,
    userId: input.userId,
    jobType: `INGEST_SITE_CRAWL`,
    correlationId,
    idempotencyKey,
    sourceBindingId: input.sourceBindingId ?? undefined,
    payload: {
      siteRootUrl: input.siteRootUrl,
      crawlMode: input.crawlMode,
      maxPages: input.maxPages,
      knowledgeCollectionId: input.knowledgeCollectionId,
      stage: `crawl_created`,
    },
  })

  const checkpoint = await client.askbIngestCrawlCheckpoint.upsert({
    where: { parentJobId: job.id },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      parentJobId: job.id,
      sourceBindingId: input.sourceBindingId,
      siteRootUrl: input.siteRootUrl,
      crawlMode: input.crawlMode,
      maxPages: input.maxPages ?? null,
      status: `discovering`,
      discoveredUrls: [],
    },
    update: {
      siteRootUrl: input.siteRootUrl,
      crawlMode: input.crawlMode,
      maxPages: input.maxPages ?? null,
      status: `discovering`,
    },
  })

  let wmInstanceId: string | undefined
  if (input.startWm !== false) {
    const started = await startKnowledgeWorkflowInstance({
      tenantId: input.tenantId,
      userId: input.userId,
      definitionKey: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
      definitionVersion: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION,
      idempotencyKey: `ingest:wm:crawl:${input.tenantId}:${job.id}`,
      inputPayloadJson: {
        tenantId: input.tenantId,
        userId: input.userId,
        ingestJobId: job.id,
        siteRootUrl: input.siteRootUrl,
        crawlMode: input.crawlMode,
        correlationId,
      },
    })
    wmInstanceId = started?.instanceId
    if (wmInstanceId) {
      await client.askbIngestJob.update({
        where: { id: job.id },
        data: {
          status: `RUNNING`,
          payload: {
            ...(typeof job.payload === `object` && job.payload ? job.payload : {}),
            wmInstanceId,
            wmDefinitionKey: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
          },
        },
      })
    }
  }

  return { job, checkpoint, created, wmInstanceId }
}

/**
 * Discovers URLs and persists checkpoint (WM step `discover_pages`).
 */
export async function discoverPagesForCrawlJob(input: {
  tenantId: string
  parentJobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.parentJobId, tenantId: input.tenantId },
  })
  if (!job || job.jobType !== `INGEST_SITE_CRAWL`) {
    throw new Error(`Site crawl job not found`)
  }

  const checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
    where: { parentJobId: job.id },
  })
  if (!checkpoint) {
    throw new Error(`Crawl checkpoint not found`)
  }

  const discovered = await discoverPageUrls({
    siteRootUrl: checkpoint.siteRootUrl,
    crawlMode: checkpoint.crawlMode as CrawlMode,
    maxPages: checkpoint.maxPages,
  })

  const discoveredUrls = discovered.map((d) => ({
    url: d.url,
    canonicalUrl: d.canonicalUrl,
    status: `discovered`,
  }))

  await client.askbIngestCrawlCheckpoint.update({
    where: { parentJobId: job.id },
    data: {
      discoveredUrls,
      status: `discovered`,
    },
  })

  await client.askbIngestJob.update({
    where: { id: job.id },
    data: {
      payload: {
        ...(typeof job.payload === `object` && job.payload ? job.payload : {}),
        stage: `discovered`,
        discoveredCount: discoveredUrls.length,
      },
    },
  })

  return { discoveredCount: discoveredUrls.length, discoveredUrls }
}

/**
 * Creates child page jobs and starts page ingest workflows (WM step `fan_out_pages`).
 */
export async function fanOutPageIngestJobs(input: {
  tenantId: string
  parentJobId: string
}) {
  const client = db as any
  const parent = await client.askbIngestJob.findFirst({
    where: { id: input.parentJobId, tenantId: input.tenantId },
  })
  if (!parent || parent.jobType !== `INGEST_SITE_CRAWL`) {
    throw new Error(`Site crawl job not found`)
  }

  const checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
    where: { parentJobId: parent.id },
  })
  if (!checkpoint) {
    throw new Error(`Crawl checkpoint not found`)
  }

  const discovered = Array.isArray(checkpoint.discoveredUrls)
    ? (checkpoint.discoveredUrls as Array<{
        url: string
        canonicalUrl: string
        pageJobId?: string
        status?: string
      }>)
    : []

  const payload =
    typeof parent.payload === `object` && parent.payload
      ? (parent.payload as Record<string, unknown>)
      : {}
  const knowledgeCollectionId =
    typeof payload.knowledgeCollectionId === `string`
      ? payload.knowledgeCollectionId
      : null

  let pagesQueued = 0
  const updatedUrls = []

  for (const page of discovered) {
    let pageJobId = page.pageJobId

    if (!pageJobId) {
      const idempotencyKey = buildPageIngestIdempotencyKey(
        input.tenantId,
        page.canonicalUrl,
      )

      const { job: pageJob } = await createIngestJob({
        tenantId: input.tenantId,
        userId: parent.userId,
        jobType: `INGEST_PAGE`,
        correlationId: parent.correlationId,
        idempotencyKey,
        parentJobId: parent.id,
        sourceBindingId: checkpoint.sourceBindingId ?? undefined,
        payload: {
          pageUrl: page.url,
          canonicalUrl: page.canonicalUrl,
          knowledgeCollectionId,
          siteRootUrl: checkpoint.siteRootUrl,
        },
      })
      pageJobId = pageJob.id
    }

    const pageStart = await startPageIngestWorkflowForJob({
      tenantId: input.tenantId,
      jobId: pageJobId,
    })

    if (pageStart.started) {
      pagesQueued += 1
    }

    updatedUrls.push({
      ...page,
      pageJobId,
      status: pageStart.started ? `queued` : `pending`,
      ...(pageStart.hollowRecovery ? { wmHollowRecovery: true } : {}),
    })
  }

  await client.askbIngestCrawlCheckpoint.update({
    where: { parentJobId: parent.id },
    data: {
      discoveredUrls: updatedUrls,
      pagesQueued,
      status: `fan_out_complete`,
    },
  })

  await client.askbIngestJob.update({
    where: { id: parent.id },
    data: {
      status: `COMPLETED`,
      completedAt: new Date(),
      payload: {
        ...payload,
        stage: `fan_out_complete`,
        pagesQueued,
      },
    },
  })

  const wmInstanceId =
    typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null
  await reconcileSiteCrawlWmAfterFanOut({
    tenantId: input.tenantId,
    parentJobId: parent.id,
    wmInstanceId,
    correlationId: parent.correlationId,
    pagesQueued,
  })

  return { pagesQueued, pageJobs: updatedUrls }
}

/**
 * Runs discover and fan_out directly on knowledge-source so the admin crawl UX
 * does not depend on WM dispatch completing before child page workflows start.
 * After fan-out, reconciles WM via STEP_COMPLETED when the instance is still on fan_out_pages.
 */
export async function advanceSiteCrawlPipelineForJob(input: {
  tenantId: string
  parentJobId: string
}): Promise<AdvanceSiteCrawlPipelineResult> {
  const client = db as any
  const parent = await client.askbIngestJob.findFirst({
    where: { id: input.parentJobId, tenantId: input.tenantId },
  })
  if (!parent || parent.jobType !== `INGEST_SITE_CRAWL`) {
    throw new Error(`Site crawl job not found`)
  }

  let checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
    where: { parentJobId: parent.id },
  })
  if (!checkpoint) {
    throw new Error(`Crawl checkpoint not found`)
  }

  if (checkpoint.status === `fan_out_complete`) {
    const urls = Array.isArray(checkpoint.discoveredUrls) ? checkpoint.discoveredUrls : []
    const parentPayload =
      typeof parent.payload === `object` && parent.payload
        ? (parent.payload as Record<string, unknown>)
        : {}
    await reconcileSiteCrawlWmAfterFanOut({
      tenantId: input.tenantId,
      parentJobId: parent.id,
      wmInstanceId:
        typeof parentPayload.wmInstanceId === `string`
          ? parentPayload.wmInstanceId
          : null,
      correlationId: parent.correlationId,
      pagesQueued: checkpoint.pagesQueued ?? 0,
    })
    return {
      stage: `fan_out_complete`,
      discoveredCount: urls.length,
      pagesQueued: checkpoint.pagesQueued ?? 0,
      ranDiscover: false,
      ranFanOut: false,
    }
  }

  let ranDiscover = false
  let ranFanOut = false
  let discoveredCount = Array.isArray(checkpoint.discoveredUrls)
    ? checkpoint.discoveredUrls.length
    : 0

  if (checkpoint.status === `discovering`) {
    const discovered = await discoverPagesForCrawlJob(input)
    ranDiscover = true
    discoveredCount = discovered.discoveredCount
    checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
      where: { parentJobId: parent.id },
    })
  }

  let pagesQueued = checkpoint?.pagesQueued ?? 0

  if (checkpoint?.status === `discovered`) {
    const fanOut = await fanOutPageIngestJobs(input)
    ranFanOut = true
    pagesQueued = fanOut.pagesQueued
    checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
      where: { parentJobId: parent.id },
    })
  }

  if (ranDiscover || ranFanOut) {
    await client.askbIngestJob.update({
      where: { id: parent.id },
      data: {
        errorMessage: null,
        ...(checkpoint?.status === `fan_out_complete`
          ? { status: `COMPLETED`, completedAt: new Date() }
          : { status: `RUNNING` }),
      },
    })
  }

  return {
    stage: checkpoint?.status ?? `unknown`,
    discoveredCount,
    pagesQueued,
    ranDiscover,
    ranFanOut,
  }
}

export async function getCrawlStatus(input: {
  tenantId: string
  parentJobId: string
}) {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.parentJobId, tenantId: input.tenantId },
    include: {
      childJobs: { orderBy: { createdAt: `asc` } },
      crawlCheckpoint: true,
    },
  })
  if (!job) {
    throw new Error(`Crawl job not found`)
  }
  return job
}
