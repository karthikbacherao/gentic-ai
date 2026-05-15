const readInt = (name: string, fallback: number): number => {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  superPort: readInt("SUPER_PORT", 8080),
  systemPort: readInt("SYSTEM_PORT", 8081),
  workerMetricsPort: readInt("WORKER_METRICS_PORT", 9090),
  systemBaseUrl:
    process.env.SYSTEM_BASE_URL ??
    "http://agent-runtime-system.gentic-system.svc.cluster.local:8081",
  natsUrl:
    process.env.NATS_URL ?? "nats://agent-runtime-nats.gentic-system.svc.cluster.local:4222",
  taskStream: process.env.NATS_TASK_STREAM ?? "AGENT_RUNTIME_TASKS",
  taskSubject: process.env.NATS_TASK_SUBJECT ?? "agent_runtime.jobs.submit",
  statusStream: process.env.NATS_STATUS_STREAM ?? "AGENT_RUNTIME_STATUS",
  statusSubjectPrefix:
    process.env.NATS_STATUS_SUBJECT_PREFIX ?? "agent_runtime.jobs.status",
  workerConsumerDurable:
    process.env.NATS_WORKER_CONSUMER_DURABLE ?? "agent-runtime-worker",
  defaultProcessingMs: readInt("WORKER_DEFAULT_PROCESSING_MS", 120),
  processingJitterMs: readInt("WORKER_PROCESSING_JITTER_MS", 30),

  // Optional: direct mem repository wiring for async processors.
  // When unset, worker remains latency-sim only.
  agentMemRedisUrl: process.env.AGENT_MEM_REDIS_URL?.trim(),

  /** Optional: WM **`POST /api/v1/workflow-completions`** after mem jobs when **`payload.wmStepCompletion`** is set (**W14**). */
  workflowManagerBaseUrl:
    process.env.AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL?.trim() ||
    process.env.WORKFLOW_MANAGER_BASE_URL?.trim() ||
    "",
  workflowManagerBearer:
    process.env.AGENT_RUNTIME_WORKFLOW_MANAGER_BEARER?.trim() ||
    process.env.WORKFLOW_MANAGER_API_TOKEN?.trim() ||
    "",

  /**
   * Redis URL shared with Workflow Manager. Prefer **`AGENT_RUNTIME_WM_REDIS_URL`**; if unset, uses **`WORKFLOW_MANAGER_REDIS_URL`** so local shells that only loaded WM `.env` still work.
   * When set, **`wm-dispatch-bridge`** can read **`askable:wm:dispatch:v1`** and workers can **XACK** after step completion.
   */
  agentRuntimeWmRedisUrl:
    process.env.AGENT_RUNTIME_WM_REDIS_URL?.trim() ||
    process.env.WORKFLOW_MANAGER_REDIS_URL?.trim() ||
    "",
  wmDispatchReadCount: readInt("AGENT_RUNTIME_WM_DISPATCH_READ_COUNT", 10),
  wmDispatchBlockMs: readInt("AGENT_RUNTIME_WM_DISPATCH_BLOCK_MS", 3000),
  wmDispatchConsumerName:
    process.env.AGENT_RUNTIME_WM_DISPATCH_CONSUMER_NAME?.trim() ||
    `agent-runtime-bridge-${process.pid}`,
};

export const jobStatusSubject = (jobId: string): string =>
  `${config.statusSubjectPrefix}.${jobId}`;
