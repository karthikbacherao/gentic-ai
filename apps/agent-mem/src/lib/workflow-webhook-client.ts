import { createHash, createHmac } from 'node:crypto';

type WorkflowWebhookRuntime = {
  url: string;
  bearer?: string;
  timeoutMs: number;
  maxRetries: number;
  signingSecret?: string;
  sendIdempotencyKey: boolean;
};

function readWorkflowWebhookRuntime(): WorkflowWebhookRuntime | null {
  const url = process.env.AGENT_MEM_WORKFLOW_WEBHOOK_URL?.trim();
  if (!url) return null;

  const timeoutRaw = process.env.AGENT_MEM_WORKFLOW_WEBHOOK_TIMEOUT_MS;
  const retriesRaw = process.env.AGENT_MEM_WORKFLOW_WEBHOOK_RETRIES;
  const timeoutMs = Math.min(60_000, Math.max(1000, Number.parseInt(timeoutRaw ?? '15000', 10) || 15_000));
  const maxRetries = Math.min(5, Math.max(0, Number.parseInt(retriesRaw ?? '0', 10) || 0));

  const idemRaw = process.env.AGENT_MEM_WORKFLOW_WEBHOOK_IDEMPOTENCY?.trim().toLowerCase();
  const sendIdempotencyKey = idemRaw === undefined || idemRaw === '' ? true : !['0', 'false', 'no', 'off'].includes(idemRaw);

  return {
    url,
    bearer: process.env.AGENT_MEM_WORKFLOW_WEBHOOK_BEARER?.trim() || undefined,
    timeoutMs,
    maxRetries,
    signingSecret: process.env.AGENT_MEM_WORKFLOW_WEBHOOK_SIGNING_SECRET?.trim() || undefined,
    sendIdempotencyKey,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetryHttpStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status < 600);
}

/**
 * POSTs JSON to **`AGENT_MEM_WORKFLOW_WEBHOOK_URL`** when configured; no-op otherwise.
 *
 * - **`AGENT_MEM_WORKFLOW_WEBHOOK_TIMEOUT_MS`** (default **15000**, clamped **1000–60000**)
 * - **`AGENT_MEM_WORKFLOW_WEBHOOK_RETRIES`** (default **0**, max **5**) on network errors and **408 / 429 / 5xx**
 * - **`Idempotency-Key`** = SHA-256 of body (disable with **`AGENT_MEM_WORKFLOW_WEBHOOK_IDEMPOTENCY=false`**)
 * - Optional **`AGENT_MEM_WORKFLOW_WEBHOOK_SIGNING_SECRET`** → **`X-Agent-Mem-Signature: v1=<hex>`** (HMAC-SHA256 over raw body)
 */
export async function postWorkflowWebhookIfConfigured(payload: Record<string, unknown>): Promise<void> {
  const cfg = readWorkflowWebhookRuntime();
  if (!cfg) return;

  const body = JSON.stringify(payload);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'agent-mem/workflow-webhook',
  };
  if (cfg.bearer) headers.Authorization = `Bearer ${cfg.bearer}`;
  if (cfg.sendIdempotencyKey) {
    headers['Idempotency-Key'] = createHash('sha256').update(body, 'utf8').digest('hex');
  }
  if (cfg.signingSecret) {
    const mac = createHmac('sha256', cfg.signingSecret).update(body, 'utf8').digest('hex');
    headers['X-Agent-Mem-Signature'] = `v1=${mac}`;
  }

  for (let attempt = 0; attempt <= cfg.maxRetries; attempt++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), cfg.timeoutMs);
    try {
      const res = await fetch(cfg.url, { method: 'POST', headers, body, signal: ac.signal });
      if (res.ok) return;
      if (!shouldRetryHttpStatus(res.status) || attempt >= cfg.maxRetries) {
        console.warn('[agent-mem] workflow webhook non-OK', res.status);
        return;
      }
    } catch (e) {
      const isAbort = e instanceof Error && e.name === 'AbortError';
      if (attempt >= cfg.maxRetries) {
        console.warn('[agent-mem] workflow webhook failed after retries', isAbort ? 'timeout' : e);
        return;
      }
    } finally {
      clearTimeout(timer);
    }
    const backoff = Math.min(2000, 100 * 2 ** attempt);
    await sleep(backoff);
  }
}
