type AgentRuntimeClientConfig = {
  baseUrl: string;
  bearer?: string;
  timeoutMs: number;
};

function readAgentRuntimeClientConfig(): AgentRuntimeClientConfig | null {
  const baseUrl = process.env.AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL?.trim();
  if (!baseUrl) return null;
  const timeoutMs = Math.min(
    60_000,
    Math.max(1000, Number.parseInt(process.env.AGENT_MEM_WORKFLOW_RUNTIME_TIMEOUT_MS ?? '15000', 10) || 15000),
  );
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    bearer: process.env.AGENT_MEM_WORKFLOW_RUNTIME_BEARER?.trim() || undefined,
    timeoutMs,
  };
}

/** True when **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`** is set. */
export function isAgentRuntimeWorkflowConfigured(): boolean {
  return readAgentRuntimeClientConfig() !== null;
}

async function fetchJsonWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

export type AgentRuntimeSubmitJobResponse = {
  accepted: boolean;
  jobId: string;
  statusUrl?: string;
  submittedAt?: number;
};

/**
 * Best-effort durable enqueue into `apps/agent-runtime` (super API).
 * Agent runtime is a lightweight NATS/JetStream job dispatcher for Phase 1 latency validation.
 *
 * Returns `true` when the runtime accepted the job; otherwise `false`.
 */
export async function startAgentRuntimeWorkflowEventIfConfigured(
  payload: Record<string, unknown>,
): Promise<boolean> {
  const cfg = readAgentRuntimeClientConfig();
  if (!cfg) return false;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'agent-mem/workflow-runtime-client',
  };
  if (cfg.bearer) headers.Authorization = `Bearer ${cfg.bearer}`;

  const res = await fetchJsonWithTimeout(
    `${cfg.baseUrl}/jobs`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ payload }),
    },
    cfg.timeoutMs,
  );

  if (!res.ok) return false;
  const body = (await res.json().catch(() => null)) as AgentRuntimeSubmitJobResponse | null;
  return Boolean(body?.accepted);
}

