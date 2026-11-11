export type ResearchBrief = {
  prompt: string;
  attachments?: Array<{ type: 'document' | 'image'; uri: string; mimeType: string }>;
};

export type ResearchReport = {
  markdown: string;
  citations: Array<{ title?: string; url?: string; note?: string }>;
  providerMeta?: Record<string, unknown>;
};

export type ResearchProviderCapabilities = {
  supportsPlanning: boolean;
  supportsStreamingThoughts: boolean;
  supportsFollowUp: boolean;
  typicalDurationHintSec: number;
};

export type ResearchJobStatus =
  | 'queued'
  | 'planning'
  | 'awaiting_approval'
  | 'running'
  | 'extracting'
  | 'succeeded'
  | 'failed'
  | 'cancelled';

export interface ResearchProvider {
  readonly id: string;
  capabilities(): ResearchProviderCapabilities;

  startPlan?(input: { jobId: string; brief: ResearchBrief }): Promise<{ externalId: string }>;
  refinePlan?(input: {
    jobId: string;
    externalId: string;
    feedback: string;
  }): Promise<{ planText: string }>;
  approveAndRun?(input: {
    jobId: string;
    externalId: string;
    approvalMessage?: string;
  }): Promise<void>;

  startRun(input: { jobId: string; brief: ResearchBrief }): Promise<{ externalId: string }>;

  getStatus(input: { externalId: string }): Promise<{
    status: 'in_progress' | 'completed' | 'failed';
    planText?: string;
    report?: ResearchReport;
    error?: string;
  }>;

  openEventStream?(input: {
    externalId: string;
    lastEventId?: string;
  }): AsyncIterable<{
    type: 'thought' | 'text' | 'done' | 'error';
    text?: string;
    eventId?: string;
  }>;
}

export type IdeationResearchJobRecord = {
  id: string;
  tenantId: string;
  userId: string;
  status: ResearchJobStatus;
  providerId: string;
  externalId?: string | null;
  parentExternalId?: string | null;
  lastEventId?: string | null;
  taskSnapshot: unknown;
  researchBrief: string;
  planText?: string | null;
  reportText?: string | null;
  reportCitations?: unknown;
  providerMeta?: unknown;
  extractedIdeaIds: string[];
  error?: string | null;
  createdAt: string;
  updatedAt: string;
};
