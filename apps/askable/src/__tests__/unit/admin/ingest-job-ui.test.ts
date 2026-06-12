import { describe, expect, it } from 'vitest';
import { effectiveIngestJobStatus, isIngestJobStillRunning } from '@/lib/admin/ingest-job-ui';

describe('ingest-job-ui', () => {
  it('maps handed_off stage to COMPLETED', () => {
    expect(
      effectiveIngestJobStatus({
        status: 'RUNNING',
        payload: { stage: 'handed_off', sourceDocumentId: 'doc-1' },
      }),
    ).toBe('COMPLETED');
  });

  it('treats handed_off jobs as not running', () => {
    expect(
      isIngestJobStillRunning({
        status: 'RUNNING',
        payload: { stage: 'handed_off' },
      }),
    ).toBe(false);
  });

  it('treats crawl_complete checkpoint as completed', () => {
    expect(
      effectiveIngestJobStatus({
        status: 'RUNNING',
        payload: {},
        crawlCheckpoint: { status: 'complete' },
      }),
    ).toBe('COMPLETED');
  });

  it('treats all queued pages completed as completed', () => {
    expect(
      effectiveIngestJobStatus({
        status: 'PENDING',
        jobType: 'INGEST_SITE_CRAWL',
        payload: {},
        crawlCheckpoint: { pagesQueued: 3, pagesCompleted: 3 },
      }),
    ).toBe('COMPLETED');
  });

  it('stops polling when progress reaches 100%', () => {
    expect(
      isIngestJobStillRunning(
        { status: 'RUNNING', payload: { stage: 'ingesting_pages' } },
        { progressPercent: 100 },
      ),
    ).toBe(false);
  });
});
