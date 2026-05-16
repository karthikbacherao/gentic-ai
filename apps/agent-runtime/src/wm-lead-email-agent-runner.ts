import {
  WM_LEAD_EMAIL_SEND_AGENT_ID,
  type WorkflowDispatchPayload,
} from "@repo/lib/gentic/wm/agent-runtime-entry";

export type WmLeadEmailStepRunResult =
  | { ok: true; sentTo: string[]; subject: string; outputText: string }
  | { ok: false; code: string; message: string };

/**
 * Executes **`askable.wm_lead_email`**: POST dispatch to Askable SMTP sender (real delivery, not LLM simulation).
 */
export async function runWmLeadEmailStepAgent(
  dispatch: WorkflowDispatchPayload,
): Promise<WmLeadEmailStepRunResult> {
  const agentId = dispatch.agentId?.trim();
  if (agentId !== WM_LEAD_EMAIL_SEND_AGENT_ID) {
    return {
      ok: false,
      code: "not_lead_email_agent",
      message: `unexpected agentId ${agentId ?? ""}`,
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
        "Set AGENT_RUNTIME_ASKABLE_BASE_URL or ASKABLE_BASE_URL so the worker can call /api/wm/lead-email/send-from-dispatch",
    };
  }

  const bearer =
    process.env.ASKABLE_WM_HITL_INTERNAL_TOKEN?.trim() ||
    process.env.AGENT_MEM_API_TOKEN?.trim() ||
    "";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/wm-lead-email-agent",
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  try {
    const res = await fetch(`${askableBase}/api/wm/lead-email/send-from-dispatch`, {
      method: "POST",
      headers,
      body: JSON.stringify(dispatch),
    });

    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;

    if (!res.ok) {
      return {
        ok: false,
        code: typeof json?.error === "string" ? json.error : "askable_lead_email_failed",
        message:
          typeof json?.message === "string"
            ? json.message
            : `Askable lead email HTTP ${res.status}`,
      };
    }

    const sentTo = Array.isArray(json?.sentTo)
      ? json.sentTo.filter((e): e is string => typeof e === "string")
      : [];
    const subject = typeof json?.subject === "string" ? json.subject : "";

    const outputText = `Email sent to ${sentTo.join(", ") || "recipient"}${subject ? ` (Subject: ${subject})` : ""}.`;

    console.log(
      `[agent-runtime:wm-lead-email] sent instanceId=${dispatch.instanceId} stepId=${dispatch.stepId} to=${sentTo.join(",")} subject=${JSON.stringify(subject)}`,
    );

    return { ok: true, sentTo, subject, outputText };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "askable_unreachable", message };
  }
}
