/**
 * HTTP bridge for **`MemService.processWorkflowEvent`** when **`processor: 'llm'`**.
 * Same contract as **`apps/agent-mem/src/lib/workflow-llm-provider.ts`** — points at
 * Askable **`POST /api/agent-mem/workflow-llm`** (or any compatible server).
 */

import type {
  MemWorkflowLlmProvider,
  MemWorkflowLlmRequest,
} from '@repo/lib/gentic/mem';

type LlmCompletionResponse = { text?: string };

export type WorkflowLlmCallResult =
  | { ok: true; text: string }
  | {
      ok: false;
      code:
        | 'http_error'
        | 'network'
        | 'json_parse'
        | 'missing_text_field'
        | 'empty_text'
        | 'aborted';
      httpStatus?: number;
      detail?: string;
    };

function readWorkflowTimeoutMs(): number {
  const raw = process.env.AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 30_000;
  return Number.isFinite(n) && n >= 1000 ? Math.min(120_000, n) : 30_000;
}

/** Host + path for logs (no query string / secrets). */
function safeWorkflowLlmUrlLabel(url: string): string {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}${u.pathname}`;
  } catch {
    return '(invalid AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL)';
  }
}

function errorChainMessage(e: unknown, depth = 0): string {
  if (e == null || depth > 6) return '';
  if (e instanceof Error) {
    const parts: string[] = [];
    if (e.message?.trim()) parts.push(e.message.trim());
    const code = (e as NodeJS.ErrnoException).code;
    if (typeof code === 'string' && code) parts.push(`code=${code}`);
    const syscall = (e as NodeJS.ErrnoException).syscall;
    if (typeof syscall === 'string' && syscall) parts.push(`syscall=${syscall}`);
    const cause = 'cause' in e ? (e as Error & { cause?: unknown }).cause : undefined;
    if (cause !== undefined && cause !== e) {
      const inner = errorChainMessage(cause, depth + 1);
      if (inner) parts.push(`cause: ${inner}`);
    }
    return parts.join(' | ');
  }
  if (typeof e === 'object' && e !== null && 'errors' in e && Array.isArray((e as AggregateError).errors)) {
    const errs = (e as AggregateError).errors.map((x) => errorChainMessage(x, depth + 1)).filter(Boolean);
    if (errs.length) return errs.join('; ');
  }
  return String(e);
}

function formatFetchNetworkDetail(url: string, e: unknown): string {
  const target = safeWorkflowLlmUrlLabel(url);
  const chain = errorChainMessage(e);
  const hint =
    /localhost|127\.0\.0\.1/i.test(url)
      ? ' (from another container/pod, localhost is usually that container — use a service DNS name, ingress URL, or host.docker.internal on Docker Desktop)'
      : '';
  const base = chain || 'fetch failed';
  return `${base} — target ${target}${hint}`;
}

async function callWorkflowLlmHttp(req: MemWorkflowLlmRequest, url: string): Promise<WorkflowLlmCallResult> {
  const timeoutMs = readWorkflowTimeoutMs();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const bearer = process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER?.trim();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'agent-runtime/workflow-llm',
  };

  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const payload = {
    tenantId: req.tenantId,
    traceId: req.traceId,
    purpose: req.purpose,
    modelId: req.modelId,
    systemPrompt: req.systemPrompt,
    userPrompt: req.userPrompt,
    temperature: req.temperature,
    maxOutputChars: req.maxOutputChars,
    tools: req.tools,
    toolContext: req.toolContext,
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: ac.signal,
    });

    const rawBody = await res.text();
    const snippet = rawBody.length > 400 ? `${rawBody.slice(0, 400)}…` : rawBody;

    if (!res.ok) {
      console.error(
        `[agent-runtime] workflow-llm HTTP ${res.status} purpose=${req.purpose} traceId=${req.traceId ?? ''} body=${snippet}`,
      );
      return {
        ok: false,
        code: 'http_error',
        httpStatus: res.status,
        detail: snippet || res.statusText,
      };
    }

    let json: LlmCompletionResponse | null = null;
    try {
      json = rawBody ? (JSON.parse(rawBody) as LlmCompletionResponse) : null;
    } catch {
      console.error(
        `[agent-runtime] workflow-llm JSON parse failed purpose=${req.purpose} traceId=${req.traceId ?? ''} body=${snippet}`,
      );
      return { ok: false, code: 'json_parse', httpStatus: res.status, detail: snippet };
    }

    if (!json || typeof json !== 'object') {
      return { ok: false, code: 'missing_text_field', detail: 'response was not a JSON object' };
    }

    if (!('text' in json)) {
      return {
        ok: false,
        code: 'missing_text_field',
        detail: `JSON keys: ${Object.keys(json).join(', ') || '(none)'}`,
      };
    }

    const txt = typeof json.text === 'string' ? json.text.trim() : '';
    if (!txt) {
      return {
        ok: false,
        code: 'empty_text',
        detail:
          'Askable returned 200 with empty text (check Gemini keys on Askable, model id, or safety blocks in Askable logs)',
      };
    }

    return { ok: true, text: txt };
  } catch (e) {
    const name = e instanceof Error ? e.name : '';
    if (name === 'AbortError') {
      console.error(
        `[agent-runtime] workflow-llm aborted (timeout ${timeoutMs}ms) purpose=${req.purpose} traceId=${req.traceId ?? ''} target=${safeWorkflowLlmUrlLabel(url)}`,
      );
      return { ok: false, code: 'aborted', detail: `timeout after ${timeoutMs}ms` };
    }
    const detail = formatFetchNetworkDetail(url, e);
    console.error(
      `[agent-runtime] workflow-llm network error purpose=${req.purpose} traceId=${req.traceId ?? ''} ${detail}`,
    );
    return { ok: false, code: 'network', detail };
  } finally {
    clearTimeout(timer);
  }
}

/** Full diagnostics for WM step runs and debugging. */
export async function callWorkflowLlmWithDiagnostics(
  req: MemWorkflowLlmRequest,
): Promise<WorkflowLlmCallResult> {
  const url = process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL?.trim();
  if (!url) {
    return { ok: false, code: 'http_error', detail: 'AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL unset' };
  }
  return callWorkflowLlmHttp(req, url);
}

export function getWorkflowLlmProviderIfConfigured(): MemWorkflowLlmProvider | undefined {
  const url = process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL?.trim();
  if (!url) {
    return undefined;
  }

  return async function runWorkflowLlm(req: MemWorkflowLlmRequest): Promise<string | undefined> {
    const r = await callWorkflowLlmHttp(req, url);
    return r.ok ? r.text : undefined;
  };
}
