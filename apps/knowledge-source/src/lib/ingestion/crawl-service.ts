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
import {
  ensureDefaultKnowledgeWmDefinitions,
  registerKnowledgeWorkflowDefinitions,
  startKnowledgeWorkflowInstance,
} from '@/lib/wm/knowledge-workflow-manager-client'
import {
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION,
} from '@repo/lib/gentic/wm'
import { startPageIngestWorkflowForJob } from '@/lib/wm/ingest-wm-orchestration'
import { reconcileSiteCrawlWmAfterFanOut } from '@/lib/wm/site-crawl-wm-reconcile'
import { resolveKnowledgeCollectionIdFromBinding } from '@/lib/ingestion/collection-resolver'

const FAN_OUT_WM_ERROR =
  `Could not start page ingest workflows. Knowledge workflow definitions may be missing for this workspace.`

function parentCrawlStatusAfterFanOut(
  pagesQueued: number,
  discoveredCount: number,
): {
  status: `RUNNING` | `COMPLETED` | `FAILED`
  stage: `ingesting_pages` | `crawl_complete` | `fan_out_failed`
  checkpointStatus: `ingesting` | `complete` | `fan_out_failed`
  completedAt: Date | null
  errorMessage: string | null
} {
  if (pagesQueued === 0 && discoveredCount > 0) {
    return {
      status: `FAILED`,
      stage: `fan_out_failed`,
      checkpointStatus: `fan_out_failed`,
      completedAt: new Date(),
      errorMessage: FAN_OUT_WM_ERROR,
    }
  }
  if (pagesQueued === 0) {
    return {
      status: `COMPLETED`,
      stage: `crawl_complete`,
      checkpointStatus: `complete`,
      completedAt: new Date(),
      errorMessage: null,
    }
  }
  return {
    status: `RUNNING`,
    stage: `ingesting_pages`,
    checkpointStatus: `ingesting`,
    completedAt: null,
    errorMessage: null,
  }
}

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
  let knowledgeCollectionId = input.knowledgeCollectionId ?? null
  if (!knowledgeCollectionId && input.sourceBindingId) {
    knowledgeCollectionId = await resolveKnowledgeCollectionIdFromBinding(
      input.sourceBindingId,
    )
  }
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
      knowledgeCollectionId,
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
  let knowledgeCollectionId =
    typeof payload.knowledgeCollectionId === `string`
      ? payload.knowledgeCollectionId
      : null
  if (!knowledgeCollectionId && checkpoint.sourceBindingId) {
    knowledgeCollectionId = await resolveKnowledgeCollectionIdFromBinding(
      checkpoint.sourceBindingId,
    )
  }

  await ensureDefaultKnowledgeWmDefinitions()

  const fanOutPages = async (): Promise<{
    pagesQueued: number
    updatedUrls: Array<{
      url: string
      canonicalUrl: string
      pageJobId?: string
      status?: string
      wmHollowRecovery?: boolean
    }>
    lastFailureReason?: string
  }> => {
    let pagesQueued = 0
    const updatedUrls: Array<{
      url: string
      canonicalUrl: string
      pageJobId?: string
      status?: string
      wmHollowRecovery?: boolean
    }> = []
    let lastFailureReason: string | undefined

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
      } else if (!pageStart.wmConfigured) {
        lastFailureReason = `wm_not_configured`
      } else if (pageStart.reason) {
        lastFailureReason = pageStart.reason
      }

      updatedUrls.push({
        ...page,
        pageJobId,
        status: pageStart.started ? `queued` : `pending`,
        ...(pageStart.hollowRecovery ? { wmHollowRecovery: true } : {}),
      })
    }

    return { pagesQueued, updatedUrls, lastFailureReason }
  }

  let { pagesQueued, updatedUrls, lastFailureReason } = await fanOutPages()

  if (pagesQueued === 0 && discovered.length > 0) {
    console.warn(
      `[crawl] page WM fan-out failed for tenant=${input.tenantId} reason=${lastFailureReason ?? 'unknown'}; binding tenant definitions and retrying once`,
    )
    await registerKnowledgeWorkflowDefinitions({
      tenantId: input.tenantId,
      forceTenantRegistration: true,
    })
    const retry = await fanOutPages()
    pagesQueued = retry.pagesQueued
    updatedUrls = retry.updatedUrls
    lastFailureReason = retry.lastFailureReason
    if (pagesQueued === 0 && lastFailureReason) {
      console.warn(
        `[crawl] page WM fan-out retry still failed tenant=${input.tenantId} reason=${lastFailureReason}`,
      )
    }
  }

  const afterFanOut = parentCrawlStatusAfterFanOut(pagesQueued, discovered.length)

  await client.askbIngestCrawlCheckpoint.update({
    where: { parentJobId: parent.id },
    data: {
      discoveredUrls: updatedUrls,
      pagesQueued,
      pagesCompleted: 0,
      status: afterFanOut.checkpointStatus,
      lastError: afterFanOut.errorMessage,
    },
  })

  await client.askbIngestJob.update({
    where: { id: parent.id },
    data: {
      status: afterFanOut.status,
      completedAt: afterFanOut.completedAt,
      errorMessage: afterFanOut.errorMessage,
      startedAt: parent.startedAt ?? new Date(),
      payload: {
        ...payload,
        stage: afterFanOut.stage,
        pagesQueued,
        pagesCompleted: 0,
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
async function maybeStartSiteCrawlWmForJob(input: {
  tenantId: string
  userId: string
  parentJobId: string
}): Promise<string | null> {
  const client = db as any
  const parent = await client.askbIngestJob.findFirst({
    where: { id: input.parentJobId, tenantId: input.tenantId },
  })
  if (!parent || parent.jobType !== `INGEST_SITE_CRAWL`) {
    return null
  }

  const payload =
    typeof parent.payload === `object` && parent.payload
      ? (parent.payload as Record<string, unknown>)
      : {}

  if (typeof payload.wmInstanceId === `string` && payload.wmInstanceId) {
    return payload.wmInstanceId
  }

  const siteRootUrl = typeof payload.siteRootUrl === `string` ? payload.siteRootUrl : null
  const crawlMode = typeof payload.crawlMode === `string` ? payload.crawlMode : `BASIC`
  if (!siteRootUrl) {
    return null
  }

  const started = await startKnowledgeWorkflowInstance({
    tenantId: input.tenantId,
    userId: input.userId,
    definitionKey: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
    definitionVersion: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION,
    idempotencyKey: `ingest:wm:crawl:${input.tenantId}:${parent.id}`,
    inputPayloadJson: {
      tenantId: input.tenantId,
      userId: input.userId,
      ingestJobId: parent.id,
      siteRootUrl,
      crawlMode,
      correlationId: parent.correlationId,
    },
  })

  const wmInstanceId = started?.instanceId
  if (!wmInstanceId) {
    return null
  }

  await client.askbIngestJob.update({
    where: { id: parent.id },
    data: {
      status: `RUNNING`,
      startedAt: parent.startedAt ?? new Date(),
      payload: {
        ...payload,
        wmInstanceId,
        wmDefinitionKey: KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
      },
    },
  })

  return wmInstanceId
}

/**
 * Runs discover + fan_out asynchronously after a fast crawl enqueue (`autoAdvance: false`).
 */
export function scheduleSiteCrawlPipelineAdvance(input: {
  tenantId: string
  userId: string
  parentJobId: string
  startWm?: boolean
}): void {
  void (async () => {
    try {
      await ensureDefaultKnowledgeWmDefinitions()
      if (input.startWm !== false) {
        await maybeStartSiteCrawlWmForJob(input)
      }
      await advanceSiteCrawlPipelineForJob({
        tenantId: input.tenantId,
        parentJobId: input.parentJobId,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(`[crawl] background advance failed job=${input.parentJobId}`, error)
      const client = db as any
      await client.askbIngestJob.updateMany({
        where: {
          id: input.parentJobId,
          tenantId: input.tenantId,
          status: { in: [`PENDING`, `RUNNING`] },
        },
        data: {
          status: `FAILED`,
          errorMessage: message.slice(0, 2000),
          completedAt: new Date(),
        },
      })
    }
  })()
}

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

  if (parent.status === `PENDING`) {
    await client.askbIngestJob.update({
      where: { id: parent.id },
      data: {
        status: `RUNNING`,
        startedAt: parent.startedAt ?? new Date(),
      },
    })
  }

  let checkpoint = await client.askbIngestCrawlCheckpoint.findUnique({
    where: { parentJobId: parent.id },
  })
  if (!checkpoint) {
    throw new Error(`Crawl checkpoint not found`)
  }

  if (checkpoint.status === `ingesting` || checkpoint.status === `complete`) {
    const urls = Array.isArray(checkpoint.discoveredUrls) ? checkpoint.discoveredUrls : []
    const parentPayload =
      typeof parent.payload === `object` && parent.payload
        ? (parent.payload as Record<string, unknown>)
        : {}
    if (checkpoint.status === `ingesting`) {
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
    }
    return {
      stage: checkpoint.status === `complete` ? `crawl_complete` : `ingesting_pages`,
      discoveredCount: urls.length,
      pagesQueued: checkpoint.pagesQueued ?? 0,
      ranDiscover: false,
      ranFanOut: false,
    }
  }

  if (checkpoint.status === `fan_out_complete`) {
    checkpoint = await client.askbIngestCrawlCheckpoint.update({
      where: { parentJobId: parent.id },
      data: { status: `ingesting` },
    })
    const parentPayload =
      typeof parent.payload === `object` && parent.payload
        ? (parent.payload as Record<string, unknown>)
        : {}
    if (parent.status === `COMPLETED`) {
      await client.askbIngestJob.update({
        where: { id: parent.id },
        data: {
          status: `RUNNING`,
          completedAt: null,
          payload: {
            ...parentPayload,
            stage: `ingesting_pages`,
          },
        },
      })
    }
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
    const urls = Array.isArray(checkpoint.discoveredUrls) ? checkpoint.discoveredUrls : []
    return {
      stage: `ingesting_pages`,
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

  if (ranDiscover && !ranFanOut) {
    await client.askbIngestJob.update({
      where: { id: parent.id },
      data: {
        errorMessage: null,
        status: `RUNNING`,
        startedAt: parent.startedAt ?? new Date(),
      },
    })
  }

  const stage =
    checkpoint?.status === `complete`
      ? `crawl_complete`
      : checkpoint?.status === `ingesting` || checkpoint?.status === `fan_out_complete`
        ? `ingesting_pages`
        : (checkpoint?.status ?? `unknown`)

  return {
    stage,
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
