import {
  WM_HITL_SYSTEM_AGENT_ID,
  type WorkflowDispatchPayload,
} from "@repo/lib/gentic/wm/agent-runtime-entry";

export type WmHitlStepRunResult =
  | { ok: true; sentTo: string[] }
  | { ok: false; code: string; message: string };

/**
 * Executes **`askable.hitl`** notify skill: POST dispatch to Askable mailer.
 * Does not resolve HITL — reviewers use email approve/deny links.
 */
export async function runWmHitlStepAgent(
  dispatch: WorkflowDispatchPayload,
): Promise<WmHitlStepRunResult> {
  if (dispatch.stepKind !== "human_approval") {
    return { ok: false, code: "not_human_approval", message: "stepKind is not human_approval" };
  }

  const agentId = dispatch.agentId?.trim() ?? WM_HITL_SYSTEM_AGENT_ID;
  if (agentId !== WM_HITL_SYSTEM_AGENT_ID) {
    return { ok: false, code: "not_hitl_agent", message: `unexpected agentId ${agentId}` };
  }

  if (!dispatch.hitlResumeToken?.trim()) {
    return {
      ok: false,
      code: "missing_hitl_resume_token",
      message: "human_approval dispatch missing hitlResumeToken",
    };
  }

  const askableBase = (
    process.env.AGENT_RUNTIME_ASKABLE_BASE_URL?.trim() ||
    process.env.ASKABLE_BASE_URL?.trim() ||
    ""
  ).replace(/\/+$/, "");

  if (!askableBase) {
    return {
      ok: false,
      code: "askable_url_missing",
      message:
        "Set AGENT_RUNTIME_ASKABLE_BASE_URL or ASKABLE_BASE_URL so the worker can call /api/wm/hitl/send-from-dispatch",
    };
  }

  const bearer =
    process.env.ASKABLE_WM_HITL_INTERNAL_TOKEN?.trim() ||
    process.env.AGENT_MEM_API_TOKEN?.trim() ||
    "";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/wm-hitl-agent",
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  try {
    const res = await fetch(`${askableBase}/api/wm/hitl/send-from-dispatch`, {
      method: "POST",
      headers,
      body: JSON.stringify(dispatch),
    });

    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;

    if (!res.ok) {
      return {
        ok: false,
        code: typeof json?.error === "string" ? json.error : "askable_hitl_failed",
        message:
          typeof json?.message === "string"
            ? json.message
            : `Askable HITL mailer HTTP ${res.status}`,
      };
    }

    const sentTo = Array.isArray(json?.sentTo)
      ? json.sentTo.filter((e): e is string => typeof e === "string")
      : [];

    return { ok: true, sentTo };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "askable_unreachable", message };
  }
}
