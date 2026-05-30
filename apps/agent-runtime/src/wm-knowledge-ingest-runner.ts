import {
  WM_KNOWLEDGE_INGEST_AGENT_ID,
  type WorkflowDispatchPayload,
} from "@repo/lib/gentic/wm/agent-runtime-entry";

export type WmKnowledgeIngestStepRunResult =
  | { ok: true; outputText: string; summary?: Record<string, unknown> }
  | { ok: false; code: string; message: string };

function isKnowledgeDefinitionKey(definitionKey: string): boolean {
  return (
    definitionKey.startsWith("knowledge.ingest.") ||
    definitionKey.startsWith("knowledge.graph.") ||
    definitionKey.startsWith("knowledge.post.")
  );
}

/**
 * Executes **`askable.knowledge.ingest`**: POST step dispatch to knowledge-source.
 */
export async function runWmKnowledgeIngestStepAgent(
  dispatch: WorkflowDispatchPayload,
): Promise<WmKnowledgeIngestStepRunResult> {
  const agentId = dispatch.agentId?.trim();
  if (
    agentId &&
    agentId !== WM_KNOWLEDGE_INGEST_AGENT_ID &&
    !isKnowledgeDefinitionKey(dispatch.definitionKey)
  ) {
    return {
      ok: false,
      code: "not_knowledge_agent",
      message: `unexpected agentId ${agentId}`,
    };
  }

  const base = (
    process.env.AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
    process.env.KNOWLEDGE_SOURCE_BASE_URL?.trim() ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3050" : "")
  ).replace(/\/+$/, "");

  if (!base) {
    return {
      ok: false,
      code: "knowledge_source_url_missing",
      message:
        "Set AGENT_RUNTIME_KNOWLEDGE_SOURCE_BASE_URL or KNOWLEDGE_SOURCE_BASE_URL",
    };
  }

  const bearer =
    process.env.KNOWLEDGE_SOURCE_WM_INTERNAL_TOKEN?.trim() ||
    process.env.KNOWLEDGE_INGEST_WM_BEARER?.trim() ||
    "";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/wm-knowledge-ingest",
  };
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  try {
    const res = await fetch(`${base}/api/wm/ingest/run-step`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        tenantId: dispatch.tenantId,
        userId: dispatch.userId,
        definitionKey: dispatch.definitionKey,
        stepId: dispatch.stepId,
        instanceId: dispatch.instanceId,
        inputPayloadJson: dispatch.inputPayloadJson,
      }),
    });

    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;

    if (!res.ok) {
      const detail =
        typeof json?.error === "string"
          ? json.error
          : `Knowledge step HTTP ${res.status}`;
      return {
        ok: false,
        code: typeof json?.code === "string" ? json.code : "knowledge_step_failed",
        message: `${detail} (POST ${base}/api/wm/ingest/run-step)`,
      };
    }

    const summary =
      json && typeof json.summary === "object" && json.summary
        ? (json.summary as Record<string, unknown>)
        : undefined;

    const outputText = `Completed ${dispatch.definitionKey}/${dispatch.stepId}`;

    console.log(
      `[agent-runtime:wm-knowledge] ok instanceId=${dispatch.instanceId} stepId=${dispatch.stepId} definitionKey=${dispatch.definitionKey}`,
    );

    return { ok: true, outputText, summary };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "knowledge_source_unreachable", message };
  }
}

export function shouldRunKnowledgeWmStep(dispatch: WorkflowDispatchPayload): boolean {
  const agentId = dispatch.agentId?.trim();
  if (agentId === WM_KNOWLEDGE_INGEST_AGENT_ID) {
    return true;
  }
  return isKnowledgeDefinitionKey(dispatch.definitionKey);
}
