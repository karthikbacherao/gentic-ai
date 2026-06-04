import {
  ackWmDispatchMessages,
  createWmRedisClient,
  WM_HITL_SYSTEM_AGENT_ID,
  WM_LEAD_EMAIL_SEND_AGENT_ID,
  workflowDispatchPayloadSchema,
  wmDispatchSequentialCompletionDedupeKey,
} from "@repo/lib/gentic/wm/agent-runtime-entry";
import { config } from "./config.js";
import { runWmStepAgent } from "./wm-agent-runner.js";
import { runWmHitlStepAgent } from "./wm-hitl-agent-runner.js";
import {
  runWmKnowledgeIngestStepAgent,
  shouldRunKnowledgeWmStep,
} from "./wm-knowledge-ingest-runner.js";
import { runWmLeadEmailStepAgent } from "./wm-lead-email-agent-runner.js";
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
 * Runs a **WM sequential** step in the worker: optional catalog agent execution, then
 * **`POST`s `workflow-completions`** and **XACK**s the Redis dispatch entry on success.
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
  // Prefer live worker env over per-job embedded values so stale queued
  // dispatch jobs cannot keep retrying with old WM credentials/base URL.
  const base = (
    (config.workflowManagerBaseUrl ?? params.workflowManagerBaseUrl) ||
    ""
  ).replace(/\/+$/, "");
  if (!base) {
    console.error(
      "[agent-runtime] wm step job needs WM base URL: set AGENT_RUNTIME_WORKFLOW_MANAGER_BASE_URL or WORKFLOW_MANAGER_BASE_URL on the worker, or on wm-dispatch-bridge (it embeds workflowManagerBaseUrl in the job).",
    );
    return "nak";
  }

  if (p.stepKind === "parallelMap") {
    await ackRedisDispatch(params.redis);
    return "ack";
  }

  if (p.stepKind === "human_approval") {
    const hitlAgentId = p.agentId?.trim() ?? WM_HITL_SYSTEM_AGENT_ID;
    if (hitlAgentId === WM_HITL_SYSTEM_AGENT_ID) {
      const hitlRun = await runWmHitlStepAgent(p);
      if (!hitlRun.ok) {
        console.error(
          `[agent-runtime] wm hitl agent failed instanceId=${p.instanceId} stepId=${p.stepId} code=${hitlRun.code} message=${hitlRun.message}`,
        );
        if (hitlRun.code === "askable_url_missing" || hitlRun.code === "askable_unreachable") {
          return "nak";
        }
      }
    }
    await ackRedisDispatch(params.redis);
    return "ack";
  }

  let executionStatus: "succeeded" | "failed" = "succeeded";

  type AgentRunPayload =
    | {
        kind: "ok";
        outputText: string;
        modelTaskKey?: string;
        presetId?: string;
        modelId?: string;
        sentTo?: string[];
      }
    | { kind: "error"; code: string; message: string }
    | { kind: "skipped" };

  let agentRun: AgentRunPayload = { kind: "skipped" };

  if (p.agentId?.trim() === WM_LEAD_EMAIL_SEND_AGENT_ID) {
    const sendRun = await runWmLeadEmailStepAgent(p);
    if (!sendRun.ok) {
      console.error(
        `[agent-runtime] wm lead email agent failed instanceId=${p.instanceId} stepId=${p.stepId} code=${sendRun.code} message=${sendRun.message}`,
      );
      if (sendRun.code === "askable_url_missing" || sendRun.code === "askable_unreachable") {
        return "nak";
      }
      agentRun = { kind: "error", code: sendRun.code, message: sendRun.message };
      executionStatus = "failed";
    } else {
      agentRun = {
        kind: "ok",
        outputText: sendRun.outputText,
        modelTaskKey: "wm_lead_email_send",
        sentTo: sendRun.sentTo,
      };
    }
  } else if (shouldRunKnowledgeWmStep(p)) {
    const knowledgeRun = await runWmKnowledgeIngestStepAgent(p);
    if (!knowledgeRun.ok) {
      console.error(
        `[agent-runtime] wm knowledge step failed instanceId=${p.instanceId} stepId=${p.stepId} code=${knowledgeRun.code} message=${knowledgeRun.message}`,
      );
      if (
        knowledgeRun.code === "knowledge_source_url_missing" ||
        knowledgeRun.code === "knowledge_source_unreachable"
      ) {
        return "nak";
      }
      agentRun = { kind: "error", code: knowledgeRun.code, message: knowledgeRun.message };
      executionStatus = "failed";
    } else {
      agentRun = {
        kind: "ok",
        outputText: knowledgeRun.outputText,
        modelTaskKey: "wm_knowledge_ingest",
      };
    }
  } else {
    const llmRun = await runWmStepAgent(p);
    if (llmRun.kind === "error") {
      console.error(
        `[agent-runtime] wm step agent run failed instanceId=${p.instanceId} stepId=${p.stepId} code=${llmRun.code} message=${llmRun.message}`,
      );
      if (
        llmRun.code === "llm_not_configured" ||
        llmRun.code === "llm_empty" ||
        llmRun.code === "llm_network" ||
        llmRun.code === "llm_timeout" ||
        llmRun.code === "llm_http_error" ||
        llmRun.code === "llm_bad_response"
      ) {
        return "nak";
      }
      agentRun = { kind: "error", code: llmRun.code, message: llmRun.message };
      executionStatus = "failed";
    } else if (llmRun.kind === "ok") {
      agentRun = {
        kind: "ok",
        outputText: llmRun.outputText,
        modelTaskKey: llmRun.modelTaskKey,
        presetId: llmRun.presetId,
        modelId: llmRun.modelId,
      };
    }
  }

  const completionDedupeKey = wmDispatchSequentialCompletionDedupeKey(params.redis.entryId);

  const payloadJson: Record<string, unknown> = {
    source: "agent-runtime-wm-step",
    taskId: p.taskId,
    correlationId: p.correlationId,
    executorAgentId: p.executorAgentId,
    stepKind: p.stepKind,
    completionDedupeKey,
    redisStreamId: params.redis.entryId,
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
  if (agentRun.kind === "ok") {
    payloadJson.agentOutput = agentRun.outputText;
    if (agentRun.modelTaskKey) payloadJson.modelTaskKey = agentRun.modelTaskKey;
    if (agentRun.presetId) payloadJson.modelPresetId = agentRun.presetId;
    if (agentRun.modelId) payloadJson.modelId = agentRun.modelId;
    if (agentRun.sentTo?.length) payloadJson.emailSentTo = agentRun.sentTo;
  } else if (agentRun.kind === "error") {
    payloadJson.agentRunError = { code: agentRun.code, message: agentRun.message };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "agent-runtime/worker",
  };
  const bearer =
    (config.workflowManagerBearer ?? params.workflowManagerBearer)?.trim() ??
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
      executionStatus,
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
    if (
      res.status === 400 &&
      /Unique constraint failed on the fields: \(`instanceId`,`seq`\)/.test(t)
    ) {
      console.warn(
        `[agent-runtime] workflow-completions duplicate transition race for instanceId=${p.instanceId} stepId=${p.stepId}; treating as ack`,
      );
      await ackRedisDispatch(params.redis);
      return "ack";
    }
    if (res.status >= 500) return "nak";
    return "nak";
  }

  await ackRedisDispatch(params.redis);
  return "ack";
}
