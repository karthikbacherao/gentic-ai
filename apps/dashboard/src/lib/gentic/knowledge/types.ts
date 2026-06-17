export type KnowledgeCollection = {
  id: string;
  key: string;
  name: string;
  crawlMode?: string | null;
  maxPages?: number | null;
  isDefault: boolean;
  publication?: {
    sourceDocumentCount: number;
    sourceChunkCount: number;
    latestProcessedAt: string | null;
    isDegradedRead: boolean;
  } | null;
};

export type SourceBinding = {
  id: string;
  canonicalUrl: string | null;
  sourceType: string;
  knowledgeCollectionId: string;
  crawlMode: string | null;
  lastSyncedAt: string | null;
};

export type IngestJob = {
  id: string;
  jobType: string;
  status: string;
  parentJobId: string | null;
  sourceBindingId: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  payload?: unknown;
  crawlCheckpoint?: {
    status?: string;
    siteRootUrl: string;
    pagesQueued: number;
    pagesCompleted: number;
  } | null;
  ingestArtifact?: {
    fileName: string;
    contentRef: string;
  } | null;
  _count?: { childJobs: number };
  sourceDocument?: {
    id: string;
    ingestProcessorRuns: Array<{
      processorKey: string;
      status: string;
      completedAt: string | null;
    }>;
  } | null;
};

export type JobProgressState = Record<
  string,
  { progressPercent: number; progressLabel: string; effectiveStatus?: string }
>;
