import { effectiveIngestJobStatus } from '@/lib/gentic/admin/ingest-job-ui';
import type { IngestJob, JobProgressState, KnowledgeCollection, SourceBinding } from './types';

export type KnowledgeSourceUi = {
  id: string;
  name: string;
  type: 'website' | 'document' | 'database' | 'api' | 'crm' | 'knowledge-base';
  status: 'active' | 'syncing' | 'error' | 'inactive';
  description: string;
  url?: string;
  lastSync: string;
  syncFrequency: string;
  documentCount?: number;
  pageCount?: number;
  tags: string[];
  connectedAgents: string[];
  syncProgress?: number;
  errorMessage?: string;
};

export type WebsiteCrawlUi = {
  id: string;
  name: string;
  url: string;
  status: 'active' | 'inactive' | 'error' | 'syncing';
  lastSync: string;
  nextSync: string;
  pagesCrawled: number;
  totalPages: number;
  syncFrequency: string;
  depth: number;
  includeImages: boolean;
  includePdfs: boolean;
  errorMessage?: string;
  syncProgress?: number;
  createdAt: string;
  updatedAt: string;
};

export type UploadedDocumentUi = {
  id: string;
  name: string;
  originalName: string;
  type: 'pdf' | 'docx' | 'txt' | 'csv' | 'pptx' | 'xlsx';
  size: number;
  status: 'uploading' | 'processing' | 'completed' | 'error' | 'queued';
  uploadProgress?: number;
  processingProgress?: number;
  uploadedAt: string;
  processedAt?: string;
  errorMessage?: string;
  tags: string[];
  connectedAgents: string[];
};

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return date.toLocaleDateString();
}

function bindingSourceType(type: string): KnowledgeSourceUi['type'] {
  const t = type.toUpperCase();
  if (t.includes('WEBSITE') || t.includes('URL')) return 'website';
  if (t.includes('FILE') || t.includes('DOCUMENT')) return 'document';
  if (t.includes('API')) return 'api';
  if (t.includes('CRM')) return 'crm';
  if (t.includes('DATABASE')) return 'database';
  return 'knowledge-base';
}

function bindingDisplayName(binding: SourceBinding): string {
  if (binding.canonicalUrl) {
    try {
      return new URL(binding.canonicalUrl).hostname;
    } catch {
      return binding.canonicalUrl;
    }
  }
  return binding.id.slice(0, 8);
}

function collectionNameForBinding(
  binding: SourceBinding,
  collections: KnowledgeCollection[],
): string {
  return collections.find((c) => c.id === binding.knowledgeCollectionId)?.name ?? 'Collection';
}

export function mapBindingToKnowledgeSource(
  binding: SourceBinding,
  collections: KnowledgeCollection[],
  runningJobIds: Set<string>,
): KnowledgeSourceUi {
  const collection = collections.find((c) => c.id === binding.knowledgeCollectionId);
  const docCount = collection?.publication?.sourceDocumentCount ?? 0;

  return {
    id: binding.id,
    name: bindingDisplayName(binding),
    type: bindingSourceType(binding.sourceType),
    status: runningJobIds.has(binding.id) ? 'syncing' : 'active',
    description: binding.canonicalUrl ?? binding.sourceType,
    url: binding.canonicalUrl ?? undefined,
    lastSync: formatRelativeTime(binding.lastSyncedAt),
    syncFrequency: 'On demand',
    documentCount: bindingSourceType(binding.sourceType) === 'document' ? docCount : undefined,
    pageCount: bindingSourceType(binding.sourceType) === 'website' ? docCount : undefined,
    tags: [collectionNameForBinding(binding, collections)],
    connectedAgents: [],
  };
}

export function mapBindingToWebsiteCrawl(
  binding: SourceBinding,
  jobs: IngestJob[],
  jobProgress: JobProgressState,
): WebsiteCrawlUi {
  const activeJob = jobs.find(
    (j) =>
      j.sourceBindingId === binding.id &&
      ['RUNNING', 'QUEUED', 'PROCESSING', 'PENDING'].includes(String(j.status).toUpperCase()),
  );
  const polled = activeJob ? jobProgress[activeJob.id] : undefined;
  const pagesQueued = activeJob?.crawlCheckpoint?.pagesQueued ?? 0;
  const pagesCompleted = activeJob?.crawlCheckpoint?.pagesCompleted ?? 0;
  const syncing = Boolean(activeJob) && pagesQueued > pagesCompleted;
  const failed = activeJob && effectiveIngestJobStatus(activeJob).toUpperCase() === 'FAILED';

  return {
    id: binding.id,
    name: bindingDisplayName(binding),
    url: binding.canonicalUrl ?? '',
    status: failed ? 'error' : syncing ? 'syncing' : 'active',
    lastSync: binding.lastSyncedAt ?? new Date().toISOString(),
    nextSync: binding.lastSyncedAt ?? new Date().toISOString(),
    pagesCrawled: pagesCompleted,
    totalPages: pagesQueued || pagesCompleted,
    syncFrequency: 'On demand',
    depth: binding.crawlMode === 'FULL_SITE' ? 5 : binding.crawlMode === 'SITEMAP' ? 3 : 2,
    includeImages: false,
    includePdfs: false,
    errorMessage: activeJob?.errorMessage ?? undefined,
    syncProgress:
      syncing && pagesQueued > 0
        ? Math.round((pagesCompleted / pagesQueued) * 100)
        : polled?.progressPercent,
    createdAt: binding.lastSyncedAt ?? new Date().toISOString(),
    updatedAt: binding.lastSyncedAt ?? new Date().toISOString(),
  };
}

function fileExtension(name: string): UploadedDocumentUi['type'] {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx' || ext === 'doc') return 'docx';
  if (ext === 'txt') return 'txt';
  if (ext === 'csv') return 'csv';
  if (ext === 'pptx' || ext === 'ppt') return 'pptx';
  if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
  return 'txt';
}

function mapJobStatus(job: IngestJob, jobProgress: JobProgressState): UploadedDocumentUi['status'] {
  const polled = jobProgress[job.id];
  const effective = (polled?.effectiveStatus ?? effectiveIngestJobStatus(job)).toUpperCase();
  if (effective === 'FAILED') return 'error';
  if (effective === 'COMPLETED' || effective === 'SUCCEEDED') return 'completed';
  if (['RUNNING', 'PROCESSING'].includes(String(job.status).toUpperCase())) return 'processing';
  if (String(job.status).toUpperCase() === 'QUEUED') return 'queued';
  return 'processing';
}

export function mapJobToUploadedDocument(job: IngestJob, jobProgress: JobProgressState): UploadedDocumentUi {
  const fileName =
    job.ingestArtifact?.fileName ??
    (typeof job.payload === 'object' && job.payload && typeof (job.payload as Record<string, unknown>).contentRef === 'string'
      ? String((job.payload as Record<string, unknown>).contentRef).split('/').pop() ?? 'document'
      : 'document');

  const status = mapJobStatus(job, jobProgress);
  const polled = jobProgress[job.id];

  return {
    id: job.id,
    name: fileName.replace(/\.[^.]+$/, '') || fileName,
    originalName: fileName,
    type: fileExtension(fileName),
    size: 0,
    status,
    uploadProgress: status === 'completed' ? 100 : polled?.progressPercent,
    processingProgress: polled?.progressPercent,
    uploadedAt: job.createdAt,
    processedAt: job.completedAt ?? undefined,
    errorMessage: job.errorMessage ?? undefined,
    tags: [],
    connectedAgents: [],
  };
}

export function computeKnowledgeStats(
  bindings: SourceBinding[],
  collections: KnowledgeCollection[],
): {
  totalSources: number;
  activeSources: number;
  totalDocuments: number;
  syncSuccessRate: number;
} {
  const totalDocuments = collections.reduce(
    (sum, c) => sum + (c.publication?.sourceDocumentCount ?? 0),
    0,
  );
  return {
    totalSources: bindings.length,
    activeSources: bindings.length,
    totalDocuments,
    syncSuccessRate: bindings.length > 0 ? 100 : 0,
  };
}

export function computeWebsiteStats(websites: WebsiteCrawlUi[]) {
  return {
    totalWebsites: websites.length,
    activeWebsites: websites.filter((w) => w.status === 'active').length,
    totalPages: websites.reduce((sum, w) => sum + w.pagesCrawled, 0),
    lastSync: websites[0]?.lastSync ?? new Date().toISOString(),
    syncErrors: websites.filter((w) => w.status === 'error').length,
  };
}

export function computeDocumentStats(documents: UploadedDocumentUi[]) {
  const completedToday = documents.filter((d) => {
    if (d.status !== 'completed' || !d.processedAt) return false;
    const processed = new Date(d.processedAt);
    const today = new Date();
    return processed.toDateString() === today.toDateString();
  }).length;

  return {
    totalDocuments: documents.length,
    totalSize: 0,
    processingQueue: documents.filter((d) => d.status === 'processing' || d.status === 'queued').length,
    completedToday,
    averageProcessingTime: 0,
    supportedFormats: ['PDF', 'DOCX', 'TXT', 'CSV', 'PPTX', 'XLSX'],
  };
}
