/**
 * Computes ingestion workflow progress for parent jobs and child page/file jobs.
 */

import { db } from '@/lib/db'

export type IngestChildStatusSummary = {
  total: number
  byStatus: Record<string, number>
  items: Array<{
    id: string
    jobType: string
    status: string
    pageUrl?: string
    canonicalUrl?: string
    errorMessage?: string | null
    createdAt: string
    completedAt?: string | null
  }>
}

export type IngestWorkflowStatus = {
  jobId: string
  jobType: string
  status: string
  /** UI-facing status when DB row lags behind pipeline stage (e.g. handed_off still RUNNING). */
  effectiveStatus: string
  parentJobId: string | null
  stage: string | null
  errorMessage: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  progressPercent: number
  progressLabel: string
  crawl?: {
    siteRootUrl: string | null
    checkpointStatus: string | null
    pagesQueued: number
    pagesCompleted: number
    discoveredUrls: Array<{
      url: string
      canonicalUrl: string
      status?: string
      pageJobId?: string
    }>
  } | null
  children: IngestChildStatusSummary
  wmInstanceId?: string | null
}

const TERMINAL = new Set([`SUCCEEDED`, `COMPLETED`, `FAILED`, `CANCELLED`])

function normalizeStatus(status: string): string {
  return status.trim().toUpperCase()
}

function isTerminal(status: string): boolean {
  return TERMINAL.has(normalizeStatus(status))
}

function childProgressPercent(summary: IngestChildStatusSummary): number {
  if (summary.total === 0) {
    return 0
  }
  const completed = (summary.byStatus.COMPLETED ?? 0) + (summary.byStatus.SUCCEEDED ?? 0)
  const failed = summary.byStatus.FAILED ?? 0
  return Math.round(((completed + failed) / summary.total) * 100)
}

function pageJobProgressPercent(status: string, stage: string | null): number {
  const normalized = normalizeStatus(status)
  if (normalized === `FAILED`) return 100
  if (normalized === `COMPLETED` || normalized === `SUCCEEDED`) return 100

  const stageWeights: Record<string, number> = {
    crawl_created: 5,
    discovering: 15,
    discovered: 25,
    fan_out: 35,
    ingesting_pages: 50,
    wm_started: 55,
    scrape: 20,
    extract: 40,
    transform: 60,
    load: 80,
    handed_off: 100,
    crawl_complete: 100,
  }
  if (stage && stageWeights[stage] !== undefined) {
    return stageWeights[stage]
  }
  if (normalized === `RUNNING` || normalized === `PROCESSING`) return 50
  if (normalized === `QUEUED` || normalized === `PENDING`) return 10
  return 0
}

function siteCrawlProgressPercent(input: {
  status: string
  stage: string | null
  pagesQueued: number
  pagesCompleted: number
  childSummary: IngestChildStatusSummary
}): { percent: number; label: string } {
  const normalized = normalizeStatus(input.status)
  if (normalized === `FAILED`) {
    return { percent: 100, label: `Failed` }
  }
  if (normalized === `COMPLETED` || normalized === `SUCCEEDED` || input.stage === `crawl_complete`) {
    return { percent: 100, label: `Complete` }
  }

  const childCompleted =
    (input.childSummary.byStatus.COMPLETED ?? 0) +
    (input.childSummary.byStatus.SUCCEEDED ?? 0)
  const pagesQueued = Math.max(input.pagesQueued, input.childSummary.total)
  const pagesCompleted = Math.max(input.pagesCompleted, childCompleted)

  if (pagesQueued > 0) {
    const childPct = Math.round((input.pagesCompleted / pagesQueued) * 100)
    const percent = Math.min(99, Math.max(15, Math.round(20 + childPct * 0.75)))
    return {
      percent,
      label: `Ingesting pages (${input.pagesCompleted}/${pagesQueued})`,
    }
  }

  const stage = input.stage ?? ``
  if (stage === `crawl_created` || stage === `discovering`) {
    return { percent: 12, label: `Discovering pages` }
  }
  if (stage === `discovered`) {
    return { percent: 20, label: `Pages discovered` }
  }
  if (stage === `fan_out` || stage === `ingesting_pages`) {
    return { percent: 25, label: `Starting page ingest` }
  }
  if (normalized === `QUEUED` || normalized === `PENDING`) {
    return { percent: 5, label: `Queued` }
  }
  return { percent: 10, label: `Starting crawl` }
}

function summarizeChildren(
  children: Array<{
    id: string
    jobType: string
    status: string
    payload: unknown
    errorMessage: string | null
    createdAt: Date
    completedAt: Date | null
  }>,
): IngestChildStatusSummary {
  const byStatus: Record<string, number> = {}
  const items = children.map((child) => {
    const key = normalizeStatus(child.status)
    byStatus[key] = (byStatus[key] ?? 0) + 1
    const payload =
      typeof child.payload === `object` && child.payload
        ? (child.payload as Record<string, unknown>)
        : {}
    return {
      id: child.id,
      jobType: child.jobType,
      status: child.status,
      pageUrl: typeof payload.pageUrl === `string` ? payload.pageUrl : undefined,
      canonicalUrl:
        typeof payload.canonicalUrl === `string` ? payload.canonicalUrl : undefined,
      errorMessage: child.errorMessage,
      createdAt: child.createdAt.toISOString(),
      completedAt: child.completedAt?.toISOString() ?? null,
    }
  })
  return { total: children.length, byStatus, items }
}

function resolveEffectiveIngestStatus(input: {
  status: string
  stage: string | null
  checkpointStatus?: string | null
  payload: Record<string, unknown>
}): string {
  const normalized = normalizeStatus(input.status)
  if (normalized === `FAILED` || normalized === `CANCELLED`) {
    return normalized
  }
  if (normalized === `COMPLETED` || normalized === `SUCCEEDED`) {
    return `COMPLETED`
  }
  if (input.stage === `crawl_complete` || input.checkpointStatus === `complete`) {
    return `COMPLETED`
  }
  if (
    input.stage === `handed_off` ||
    (typeof input.payload.sourceDocumentId === `string` && input.payload.sourceDocumentId)
  ) {
    return `COMPLETED`
  }
  return input.status
}

export async function getIngestWorkflowStatus(input: {
  tenantId: string
  jobId: string
}): Promise<IngestWorkflowStatus | null> {
  const client = db as any
  const job = await client.askbIngestJob.findFirst({
    where: { id: input.jobId, tenantId: input.tenantId },
    include: {
      crawlCheckpoint: true,
      childJobs: {
        orderBy: { createdAt: `asc` },
        select: {
          id: true,
          jobType: true,
          status: true,
          payload: true,
          errorMessage: true,
          createdAt: true,
          completedAt: true,
        },
      },
    },
  })

  if (!job) {
    return null
  }

  const payload =
    typeof job.payload === `object` && job.payload
      ? (job.payload as Record<string, unknown>)
      : {}
  const stage = typeof payload.stage === `string` ? payload.stage : null
  const children = summarizeChildren(job.childJobs ?? [])

  let progressPercent = 0
  let progressLabel = `Starting`

  if (job.jobType === `INGEST_SITE_CRAWL`) {
    const checkpoint = job.crawlCheckpoint
    const checkpointStatus =
      typeof checkpoint?.status === `string` ? checkpoint.status : null
    const effectiveStage =
      stage ??
      (checkpointStatus === `discovering`
        ? `discovering`
        : checkpointStatus === `discovered`
          ? `discovered`
          : null)
    const crawlProgress = siteCrawlProgressPercent({
      status: job.status,
      stage: effectiveStage,
      pagesQueued: checkpoint?.pagesQueued ?? Number(payload.pagesQueued ?? 0),
      pagesCompleted: checkpoint?.pagesCompleted ?? Number(payload.pagesCompleted ?? 0),
      childSummary: children,
    })
    progressPercent = crawlProgress.percent
    progressLabel = crawlProgress.label
  } else if (job.parentJobId) {
    progressPercent = pageJobProgressPercent(job.status, stage)
    progressLabel = isTerminal(job.status) ? job.status : stage ?? job.status
  } else {
    progressPercent = pageJobProgressPercent(job.status, stage)
    progressLabel = isTerminal(job.status) ? job.status : stage ?? job.status
  }

  const discoveredUrls = Array.isArray(job.crawlCheckpoint?.discoveredUrls)
    ? (job.crawlCheckpoint.discoveredUrls as Array<{
        url: string
        canonicalUrl: string
        status?: string
        pageJobId?: string
      }>)
    : []

  return {
    jobId: job.id,
    jobType: job.jobType,
    status: job.status,
    effectiveStatus: resolveEffectiveIngestStatus({
      status: job.status,
      stage,
      checkpointStatus: job.crawlCheckpoint?.status ?? null,
      payload,
    }),
    parentJobId: job.parentJobId ?? null,
    stage,
    errorMessage: job.errorMessage ?? null,
    startedAt: job.startedAt?.toISOString() ?? null,
    completedAt: job.completedAt?.toISOString() ?? null,
    createdAt: job.createdAt.toISOString(),
    progressPercent,
    progressLabel,
    crawl:
      job.jobType === `INGEST_SITE_CRAWL`
        ? {
            siteRootUrl: job.crawlCheckpoint?.siteRootUrl ?? null,
            checkpointStatus: job.crawlCheckpoint?.status ?? null,
            pagesQueued: job.crawlCheckpoint?.pagesQueued ?? 0,
            pagesCompleted: job.crawlCheckpoint?.pagesCompleted ?? 0,
            discoveredUrls,
          }
        : null,
    children,
    wmInstanceId: typeof payload.wmInstanceId === `string` ? payload.wmInstanceId : null,
  }
}
