import {
  ackWmDispatchMessages,
  createWmRedisClient,
  workflowDispatchPayloadSchema,
  wmDispatchSequentialCompletionDedupeKey,
} from "@repo/lib/gentic/wm/agent-runtime-entry";
import { config } from "./config.js";
import type { WmStepJobRedisMeta } from "./wm-step-dispatch-types.js";

async function ackRedisDispatch(meta: WmStepJobRedisMeta): Promise<void> {
  const url = (meta.redisUrl ?? config.agentRuntimeWmRedisUrl)?.trim();
  if (!url) return;
  const client = createWmRedisClient(url);
  try {
    await ackWmDispatchMessages(client, meta.streamKey, meta.groupName, [meta.entryId]);
  } finally {
    await client.quit();
  }
}

/**
 * Runs a **WM sequential** step: validates the B5.3 dispatch payload, **`POST`s `workflow-completions`**
 * (or **XACK**-only for non-sequential kinds), then **XACK**s the Redis dispatch entry on success.
 * Returns how the JetStream message should be settled (**`ack` | `nak` | `term`**).
 *
 * Agent catalog hydration / LLM execution can be layered here later; the control-plane contract is completion + **XACK**.
 */
export async function processWmStepDispatchJob(params: {
  dispatchRaw: Record<string, unknown>;
  redis: WmStepJobRedisMeta;
  workflowManagerBaseUrl?: string;
  workflowManagerBearer?: string;
}): Promise<"ack" | "nak" | "term"> {
  if (
    !params.redis.streamKey?.trim() ||
    !params.redis.groupName?.trim() ||
    !params.redis.entryId?.trim()
  ) {
    console.error("[agent-runtime] wm step job missing redis stream metadata");
    return "term";
  }

  const redisUrl = (params.redis.redisUrl ?? config.agentRuntimeWmRedisUrl)?.trim();
  if (!redisUrl) {
    console.error(
      "[agent-runtime] WM step job needs Redis for XACK: set AGENT_RUNTIME_WM_REDIS_URL or WORKFLOW_MANAGER_REDIS_URL on the worker, or run wm-dispatch-bridge (it embeds redisUrl in the job).",
    );
    return "term";
  }

  const parsed = workflowDispatchPayloadSchema.safeParse(params.dispatchRaw);
  if (!parsed.success) {
    console.error("[agent-runtime] invalid wm dispatch payload", parsed.error.message);
    await ackRedisDispatch(params.redis);
    return "term";
  }

  const p = parsed.data;
  const base = (
    (params.workflowManagerBaseUrl ?? config.workflowManagerBaseUrl) ||
    ""
  ).replace(/\/+$/, "");
  if (!base) {
    console.error(
      "[agent-runtime] wm step job needs WM base URL: set AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL or WORKFLOW_MANAGER_BASE_URL on the worker, or on wm-dispatch-bridge (it embeds workflowManagerBaseUrl in the job).",
    );
    return "nak";
  }

  if (p.stepKind === "human_approval" || p.stepKind === "parallelMap") {
    await ackRedisDispatch(params.redis);
    return "ack";
  }

  const completionDedupeKey = wmDispatchSequentialCompletionDedupeKey(params.redis.entryId);

  const payloadJson: Record<string, unknown> = {
    source: "agent-runtime-wm-step",
    taskId: p.taskId,
    correlationId: p.correlationId,
    executorAgentId: p.executorAgentId,
    stepKind: p.stepKind,
  };

  if (p.agentId) {
    payloadJson.agentId = p.agentId;
  }
  if (p.task) {
    payloadJson.taskInstructions = p.task.instructions;
    if (p.task.details !== undefined) {
      payloadJson.taskDetails = p.task.details;
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/worker",
  };
  const bearer =
    (params.workflowManagerBearer ?? config.workflowManagerBearer)?.trim() ??
    "";
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  if (p.correlationId?.trim()) {
    headers["X-Correlation-Id"] = p.correlationId.trim().slice(0, 256);
  }

  const res = await fetch(`${base}/api/v1/workflow-completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      tenantId: p.tenantId,
      instanceId: p.instanceId,
      type: "STEP_COMPLETED",
      stepId: p.stepId,
      actorType: "executor",
      actorId: "agent-runtime",
      executionStatus: "succeeded",
      completionDedupeKey,
      payloadJson,
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    console.error(`[agent-runtime] workflow-completions ${res.status}`, t.slice(0, 500));
    if (res.status === 404) {
      await ackRedisDispatch(params.redis);
      return "term";
    }
    if (res.status >= 500) return "nak";
    return "nak";
  }

  await ackRedisDispatch(params.redis);
  return "ack";
}
