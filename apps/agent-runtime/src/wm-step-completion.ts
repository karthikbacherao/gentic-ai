import { config } from "./config.js";

type WmStepCompletion = {
  tenantId: string;
  instanceId: string;
  stepId: string;
  completionDedupeKey?: string;
  correlationId?: string;
};

function pickWmStepCompletion(jobPayload: Record<string, unknown>): WmStepCompletion | null {
  const raw = jobPayload.wmStepCompletion;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const w = raw as Record<string, unknown>;
  const tenantId = typeof w.tenantId === "string" ? w.tenantId.trim() : "";
  const instanceId = typeof w.instanceId === "string" ? w.instanceId.trim() : "";
  const stepId = typeof w.stepId === "string" ? w.stepId.trim() : "";
  if (!tenantId || !instanceId || !stepId) return null;
  const completionDedupeKey =
    typeof w.completionDedupeKey === "string" && w.completionDedupeKey.trim()
      ? w.completionDedupeKey.trim()
      : undefined;
  const correlationId =
    typeof w.correlationId === "string" && w.correlationId.trim()
      ? w.correlationId.trim().slice(0, 256)
      : undefined;
  return { tenantId, instanceId, stepId, completionDedupeKey, correlationId };
}

/**
 * After **`MemService.processWorkflowEvent`** succeeds, optionally **`POST`** WM **`workflow-completions`**
 * when the job **`payload`** includes **`wmStepCompletion`** (**W14**).
 */
export async function maybePostWorkflowManagerStepCompletedAfterMemJob(
  jobPayload: Record<string, unknown>,
): Promise<void> {
  const base = config.workflowManagerBaseUrl?.replace(/\/+$/, "") ?? "";
  if (!base) return;
  const completion = pickWmStepCompletion(jobPayload);
  if (!completion) return;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/worker",
  };
  const bearer = config.workflowManagerBearer?.trim();
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const jobCorr =
    typeof jobPayload.correlationId === "string" && jobPayload.correlationId.trim()
      ? jobPayload.correlationId.trim().slice(0, 256)
      : undefined;
  const corr = completion.correlationId ?? jobCorr;
  if (corr) headers["X-Correlation-Id"] = corr;
  const dedupe =
    completion.completionDedupeKey ||
    `agent-runtime:${completion.instanceId}:${completion.stepId}`;
  const res = await fetch(`${base}/api/v1/workflow-completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      tenantId: completion.tenantId,
      instanceId: completion.instanceId,
      type: "STEP_COMPLETED",
      stepId: completion.stepId,
      actorType: "executor",
      executionStatus: "succeeded",
      completionDedupeKey: dedupe,
      payloadJson: { source: "agent-runtime-mem-job" },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    console.error(
      `[agent-runtime] workflow-completions HTTP ${res.status}: ${t.slice(0, 400)}`,
    );
  }
}
