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

function readWorkflowTimeoutMs(): number {

  const raw = process.env.AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 30_000;
  return Number.isFinite(n) && n >= 1000 ? Math.min(120_000, n) : 30_000;

}

export function getWorkflowLlmProviderIfConfigured(): MemWorkflowLlmProvider | undefined {

  const url = process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL?.trim();
  if (!url) {
    return undefined;
  }

  return async function runWorkflowLlm(
    req: MemWorkflowLlmRequest,
  ): Promise<string | undefined> {

    const timeoutMs = readWorkflowTimeoutMs();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    const bearer = process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER?.trim();

    try {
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
      };

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: ac.signal,
      });

      if (!res.ok) {
        return undefined;
      }

      const json = (await res.json().catch(() => null)) as LlmCompletionResponse | null;
      const txt = typeof json?.text === 'string' ? json.text.trim() : '';
      return txt || undefined;

    }

    catch {
      return undefined;
    }

    finally {
      clearTimeout(timer);
    }

  };

}
