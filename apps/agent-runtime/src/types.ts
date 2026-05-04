export type JobStatus = "queued" | "processing" | "done" | "failed";

export type RuntimeJob = {
  jobId: string;
  payload: Record<string, unknown>;
  submittedAt: number;
};

export type JobRecord = {
  jobId: string;
  status: JobStatus;
  submittedAt: number;
  enqueuedAt?: number;
  startedAt?: number;
  completedAt?: number;
  queueLatencyMs?: number;
  processingLatencyMs?: number;
  totalLatencyMs?: number;
  error?: string;
  workerId?: string;
  payload?: Record<string, unknown>;
};
