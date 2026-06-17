'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  genticAdminFetch,
  genticKnowledgeCollectionsPath,
  genticKnowledgeJobsPath,
  genticKnowledgeStatusPath,
} from '@/lib/gentic/admin/knowledge-fetch';
import { isIngestJobStillRunning } from '@/lib/gentic/admin/ingest-job-ui';
import type {
  IngestJob,
  JobProgressState,
  KnowledgeCollection,
  SourceBinding,
} from '@/lib/gentic/knowledge/types';

export type KnowledgeOpsMessage = { type: 'success' | 'error' | 'info'; text: string } | null;

export function useKnowledgeOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [collections, setCollections] = React.useState<KnowledgeCollection[]>([]);
  const [bindings, setBindings] = React.useState<SourceBinding[]>([]);
  const [jobs, setJobs] = React.useState<IngestJob[]>([]);
  const [collectionId, setCollectionId] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<KnowledgeOpsMessage>(null);
  const [jobProgress, setJobProgress] = React.useState<JobProgressState>({});
  const completedPollRef = React.useRef<Set<string>>(new Set());
  const jobProgressRef = React.useRef(jobProgress);
  const pollTimerRef = React.useRef<number | null>(null);

  jobProgressRef.current = jobProgress;

  const refresh = React.useCallback(
    async (options?: { silent?: boolean }) => {
      const headers = getAuthHeaders();
      if (!headers.Authorization) {
        setLoading(false);
        return;
      }
      const silent = options?.silent === true;
      if (!silent) setLoading(true);
      try {
        const [colData, jobData] = await Promise.all([
          genticAdminFetch<{ collections: KnowledgeCollection[]; bindings: SourceBinding[] }>(
            genticKnowledgeCollectionsPath,
            headers,
          ),
          genticAdminFetch<{ jobs: IngestJob[] }>(
            genticKnowledgeJobsPath({ parentOnly: true, limit: 50 }),
            headers,
          ),
        ]);
        const nextCollections = colData.collections ?? [];
        setCollections(nextCollections);
        setBindings(colData.bindings ?? []);
        setJobs(jobData.jobs ?? []);
        const defaultCol = nextCollections.find((c) => c.isDefault) ?? nextCollections[0];
        setCollectionId((prev) => prev || defaultCol?.id || '');
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to load knowledge data' });
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [getAuthHeaders],
  );

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  React.useEffect(() => {
    const running = jobs.filter((job) =>
      isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
    );
    if (running.length === 0) return;

    const headers = getAuthHeaders();
    if (!headers.Authorization) return;

    const stopPolling = () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };

    const poll = async () => {
      const active = jobs.filter((job) =>
        isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
      );
      if (active.length === 0) {
        stopPolling();
        return;
      }

      const updates: JobProgressState = {};
      let shouldRefreshJobs = false;
      await Promise.all(
        active.map(async (job) => {
          try {
            const data = await genticAdminFetch<{
              status?: { progressPercent: number; progressLabel: string; effectiveStatus?: string };
            }>(genticKnowledgeStatusPath(job.id), headers);
            if (data.status) {
              updates[job.id] = {
                progressPercent: data.status.progressPercent,
                progressLabel: data.status.progressLabel,
                effectiveStatus: data.status.effectiveStatus,
              };
              const materiallyComplete =
                data.status.progressPercent >= 100 || data.status.effectiveStatus === 'COMPLETED';
              if (materiallyComplete && !completedPollRef.current.has(job.id)) {
                completedPollRef.current.add(job.id);
                shouldRefreshJobs = true;
              }
            }
          } catch {
            // ignore per-job poll errors
          }
        }),
      );

      if (Object.keys(updates).length > 0) {
        setJobProgress((prev) => {
          const next = { ...prev, ...updates };
          jobProgressRef.current = next;
          return next;
        });
      }
      if (shouldRefreshJobs) {
        void refresh({ silent: true });
      }

      const stillRunning = jobs.filter((job) =>
        isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
      );
      if (stillRunning.length === 0) stopPolling();
    };

    void poll();
    pollTimerRef.current = window.setInterval(() => void poll(), 5_000);
    return stopPolling;
  }, [jobs, getAuthHeaders, refresh]);

  const startCrawl = React.useCallback(
    async (input: {
      siteRootUrl: string;
      crawlMode?: 'BASIC' | 'SITEMAP' | 'FULL_SITE';
      maxPages?: number;
      sourceBindingId?: string;
    }) => {
      setSubmitting(true);
      setMessage(null);
      try {
        await genticAdminFetch('/api/gentic/admin/knowledge/crawl', getAuthHeaders(), {
          method: 'POST',
          body: JSON.stringify({
            siteRootUrl: input.siteRootUrl.trim(),
            knowledgeCollectionId: collectionId || undefined,
            crawlMode: input.crawlMode ?? 'BASIC',
            maxPages: input.maxPages,
            sourceBindingId: input.sourceBindingId,
          }),
        });
        setMessage({ type: 'success', text: 'Crawl started' });
        await refresh({ silent: true });
        return true;
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Crawl failed' });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [collectionId, getAuthHeaders, refresh],
  );

  const uploadFiles = React.useCallback(
    async (files: FileList | null) => {
      if (!files?.length) return false;
      setSubmitting(true);
      setMessage(null);
      try {
        let started = 0;
        const warnings: string[] = [];
        for (const file of Array.from(files)) {
          const form = new FormData();
          form.append('file', file);
          if (collectionId) form.append('knowledgeCollectionId', collectionId);
          const result = await genticAdminFetch<{
            warning?: string;
            workflow?: { started?: boolean };
          }>('/api/gentic/admin/knowledge/uploads', getAuthHeaders(), {
            method: 'POST',
            body: form,
          });
          if (result.workflow?.started !== false && !result.warning) {
            started += 1;
          } else if (result.warning) {
            warnings.push(`${file.name}: ${result.warning}`);
          } else {
            started += 1;
          }
        }
        if (warnings.length > 0) {
          setMessage({ type: 'error', text: warnings.join(' ') });
        } else {
          setMessage({
            type: 'success',
            text: `Uploaded ${files.length} file(s). Ingest started for ${started}.`,
          });
        }
        await refresh({ silent: true });
        return true;
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Upload failed' });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [collectionId, getAuthHeaders, refresh],
  );

  const reingest = React.useCallback(
    async (jobId: string) => {
      setMessage(null);
      try {
        await genticAdminFetch('/api/gentic/admin/knowledge/reingest', getAuthHeaders(), {
          method: 'POST',
          body: JSON.stringify({ jobId }),
        });
        setMessage({ type: 'success', text: 'Re-ingest started' });
        await refresh({ silent: true });
        return true;
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Re-ingest failed' });
        return false;
      }
    },
    [getAuthHeaders, refresh],
  );

  const syncBinding = React.useCallback(
    async (binding: SourceBinding) => {
      if (!binding.canonicalUrl) {
        setMessage({ type: 'error', text: 'Source has no URL to sync' });
        return false;
      }
      return startCrawl({
        siteRootUrl: binding.canonicalUrl,
        crawlMode: (binding.crawlMode as 'BASIC' | 'SITEMAP' | 'FULL_SITE') ?? 'BASIC',
        sourceBindingId: binding.id,
      });
    },
    [startCrawl],
  );

  const runningBindingIds = React.useMemo(() => {
    const ids = new Set<string>();
    for (const job of jobs) {
      if (job.sourceBindingId && isIngestJobStillRunning(job, jobProgress[job.id])) {
        ids.add(job.sourceBindingId);
      }
    }
    return ids;
  }, [jobs, jobProgress]);

  const createCollection = React.useCallback(
    async (input: { name: string; isDefault?: boolean }) => {
      setMessage(null);
      setSubmitting(true);
      try {
        const result = await genticAdminFetch<{ collection: KnowledgeCollection }>(
          genticKnowledgeCollectionsPath,
          getAuthHeaders(),
          {
            method: 'POST',
            body: JSON.stringify(input),
          },
        );
        setMessage({ type: 'success', text: `Collection "${result.collection.name}" created` });
        await refresh({ silent: true });
        setCollectionId(result.collection.id);
        return true;
      } catch (e) {
        setMessage({
          type: 'error',
          text: e instanceof Error ? e.message : 'Failed to create collection',
        });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [getAuthHeaders, refresh],
  );

  const updateCollection = React.useCallback(
    async (collectionId: string, input: { name: string; isDefault?: boolean }) => {
      setMessage(null);
      setSubmitting(true);
      try {
        await genticAdminFetch(
          `${genticKnowledgeCollectionsPath}/${encodeURIComponent(collectionId)}`,
          getAuthHeaders(),
          {
            method: 'PATCH',
            body: JSON.stringify(input),
          },
        );
        setMessage({ type: 'success', text: 'Collection updated' });
        await refresh({ silent: true });
        return true;
      } catch (e) {
        setMessage({
          type: 'error',
          text: e instanceof Error ? e.message : 'Failed to update collection',
        });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [getAuthHeaders, refresh],
  );

  const archiveCollection = React.useCallback(
    async (collectionId: string) => {
      setMessage(null);
      setSubmitting(true);
      try {
        await genticAdminFetch(
          `${genticKnowledgeCollectionsPath}/${encodeURIComponent(collectionId)}`,
          getAuthHeaders(),
          { method: 'DELETE' },
        );
        setMessage({ type: 'success', text: 'Collection archived' });
        await refresh({ silent: true });
        return true;
      } catch (e) {
        setMessage({
          type: 'error',
          text: e instanceof Error ? e.message : 'Failed to archive collection',
        });
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [getAuthHeaders, refresh],
  );

  return {
    authLoading,
    collections,
    bindings,
    jobs,
    collectionId,
    setCollectionId,
    loading,
    submitting,
    message,
    setMessage,
    jobProgress,
    refresh,
    startCrawl,
    uploadFiles,
    reingest,
    syncBinding,
    runningBindingIds,
    createCollection,
    updateCollection,
    archiveCollection,
  };
}
