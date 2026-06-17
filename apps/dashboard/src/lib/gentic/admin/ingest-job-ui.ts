/** Shared ingest job display helpers for Gentic operator knowledge surfaces. */

export type IngestJobLike = {
  status: string;
  jobType?: string;
  payload?: unknown;
  crawlCheckpoint?: {
    status?: string | null;
    pagesQueued?: number;
    pagesCompleted?: number;
  } | null;
};

export type IngestJobPollState = {
  effectiveStatus?: string;
  progressPercent?: number;
};

function readPayload(payload: unknown): Record<string, unknown> {
  return typeof payload === 'object' && payload ? (payload as Record<string, unknown>) : {};
}

export function effectiveIngestJobStatus(job: IngestJobLike): string {
  const normalized = String(job.status ?? '').toUpperCase();
  if (normalized === 'FAILED' || normalized === 'CANCELLED') {
    return normalized;
  }
  if (normalized === 'COMPLETED' || normalized === 'SUCCEEDED') {
    return 'COMPLETED';
  }

  const payload = readPayload(job.payload);
  const stage = typeof payload.stage === 'string' ? payload.stage : null;
  const checkpointStatus = job.crawlCheckpoint?.status ?? null;
  const pagesQueued = job.crawlCheckpoint?.pagesQueued ?? Number(payload.pagesQueued ?? 0);
  const pagesCompleted = job.crawlCheckpoint?.pagesCompleted ?? Number(payload.pagesCompleted ?? 0);

  if (pagesQueued > 0 && pagesCompleted >= pagesQueued) {
    return 'COMPLETED';
  }

  if (stage === 'crawl_complete' || checkpointStatus === 'complete') {
    return 'COMPLETED';
  }
  if (stage === 'handed_off' || (typeof payload.sourceDocumentId === 'string' && payload.sourceDocumentId)) {
    return 'COMPLETED';
  }

  return String(job.status ?? 'UNKNOWN');
}

export function isIngestJobStillRunning(
  job: IngestJobLike,
  polled?: IngestJobPollState,
): boolean {
  if (polled?.effectiveStatus?.toUpperCase() === 'COMPLETED') {
    return false;
  }
  if (typeof polled?.progressPercent === 'number' && polled.progressPercent >= 100) {
    return false;
  }

  const effective = effectiveIngestJobStatus(job).toUpperCase();
  if (['COMPLETED', 'SUCCEEDED', 'FAILED', 'CANCELLED'].includes(effective)) {
    return false;
  }
  return ['RUNNING', 'QUEUED', 'PENDING', 'PROCESSING'].includes(String(job.status ?? '').toUpperCase());
}
