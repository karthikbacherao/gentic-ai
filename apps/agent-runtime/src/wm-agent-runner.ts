import {
  agentUsesIntegrationTools,
  buildIntegrationToolDeclarations,
  resolveWmIntegrationToolContext,
  tryHydrateWmDispatchEnvelopeWithPackagedRegistries,
  type HydratedAgentDispatch,
  type WorkflowDispatchPayload,
} from "@repo/lib/gentic/wm/agent-runtime-entry";
import {
  callWorkflowLlmWithDiagnostics,
  getWorkflowLlmProviderIfConfigured,
} from "./workflow-llm-provider.js";

export type WmStepAgentRunResult =
  | { kind: "skipped" }
  | {
      kind: "ok";
      outputText: string;
      agentId: string;
      modelTaskKey: string;
      presetId?: string;
      modelId?: string;
    }
  | { kind: "error"; code: string; message: string };

function buildStepUserPrompt(dispatch: WorkflowDispatchPayload): string {
  const task = dispatch.task;
  if (!task) return "";
  const parts = [task.instructions.trim()];
  if (task.details !== undefined) {
    const details = JSON.stringify(task.details, null, 2);
    if (details) {
      parts.push("---", "Context / details:", details);
    }
  }
  const inp = dispatch.inputPayloadJson;
  if (inp && typeof inp === "object" && !Array.isArray(inp) && Object.keys(inp).length > 0) {
    parts.push(
      "---",
      "Workflow instance input (from POST /api/v1/instances):",
      JSON.stringify(inp, null, 2),
    );
  }
  return parts.filter(Boolean).join("\n\n");
}

function buildAgentSystemPrompt(hydrated: HydratedAgentDispatch): string {
  const sections: string[] = [];
  const base = hydrated.agent.systemPrompt?.trim();
  if (base) {
    sections.push(base);
  }
  if (hydrated.skills.length > 0) {
    const skillLines = hydrated.skills.map((skill) => {
      const label = skill.name?.trim() || skill.skillId;
      const body = skill.instructions?.trim() || skill.description?.trim() || "";
      return body ? `${label}: ${body}` : label;
    });
    sections.push(
      ["Active skills:", ...skillLines.map((line) => `- ${line}`)].join("\n"),
    );
  }
  return sections.join("\n\n").trim();
}

function maxOutputCharsForPreset(hydrated: HydratedAgentDispatch): number {
  const tokens = hydrated.preset?.maxOutputTokens;
  if (typeof tokens === "number" && Number.isFinite(tokens) && tokens > 0) {
    return Math.min(16_000, Math.max(512, Math.floor(tokens * 4)));
  }
  return 4096;
}

/** Max characters of LLM output logged to stdout (full output still returned to WM). */
function wmLlmLogMaxChars(): number {
  const raw = process.env.AGENT_RUNTIME_WM_LLM_LOG_MAX_CHARS?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 4000;
  return Number.isFinite(n) && n >= 200 ? Math.min(100_000, n) : 4000;
}

function logWmStepLlmOutput(dispatch: WorkflowDispatchPayload, modelId: string | undefined, outputText: string): void {
  const max = wmLlmLogMaxChars();
  const fullLen = outputText.length;
  const clipped = fullLen > max;
  const payload = clipped ? `${outputText.slice(0, max)}…` : outputText;
  console.log(
    `[agent-runtime:wm-llm] LLM response instanceId=${dispatch.instanceId} stepId=${dispatch.stepId} taskId=${dispatch.taskId} modelId=${modelId ?? ""} chars=${fullLen}${clipped ? ` logMaxChars=${max}` : ""} text=${JSON.stringify(payload)}`,
  );
}

/**
 * Hydrates catalog **agentId** / **task** on a WM dispatch envelope and runs the step via the
 * configured workflow LLM provider (typically Askable **`/api/agent-mem/workflow-llm`**).
 */
export async function runWmStepAgent(
  dispatch: WorkflowDispatchPayload,
): Promise<WmStepAgentRunResult> {
  if (!dispatch.agentId?.trim() || !dispatch.task) {
    return { kind: "skipped" };
  }

  const hydratedResult = tryHydrateWmDispatchEnvelopeWithPackagedRegistries(dispatch);
  if ("error" in hydratedResult) {
    return { kind: "error", code: "hydrate_failed", message: hydratedResult.error };
  }
  if ("skipped" in hydratedResult) {
    return { kind: "skipped" };
  }

  if (!getWorkflowLlmProviderIfConfigured()) {
    return {
      kind: "error",
      code: "llm_not_configured",
      message:
        "Set AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL (e.g. Askable /api/agent-mem/workflow-llm) to run agentic WM steps",
    };
  }

  const { hydrated } = hydratedResult;
  const systemPrompt = buildAgentSystemPrompt(hydrated);
  const userPrompt = buildStepUserPrompt(dispatch);

  const integrationTools = agentUsesIntegrationTools(hydrated)
    ? buildIntegrationToolDeclarations(hydrated)
    : undefined;

  const llmResult = await callWorkflowLlmWithDiagnostics({
    tenantId: dispatch.tenantId,
    traceId: dispatch.correlationId ?? dispatch.taskId,
    purpose: "wm_step",
    modelId: hydrated.preset?.modelId,
    systemPrompt: systemPrompt || undefined,
    userPrompt,
    temperature: hydrated.preset?.temperature,
    maxOutputChars: maxOutputCharsForPreset(hydrated),
    tools: integrationTools,
    toolContext: integrationTools?.length
      ? resolveWmIntegrationToolContext(dispatch)
      : undefined,
  });

  if (!llmResult.ok) {
    const suffix = llmResult.detail ? ` — ${llmResult.detail}` : "";
    if (llmResult.code === "http_error") {
      const hint =
        llmResult.httpStatus === 401 || llmResult.httpStatus === 403
          ? "Check AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER matches Askable AGENT_MEM_API_TOKEN."
          : llmResult.httpStatus === 503
            ? "Askable may be missing GOOGLE_GENERATIVE_AI_API_KEY / GEMINI_API_KEY or AGENT_MEM_API_TOKEN."
            : "";
      return {
        kind: "error",
        code: "llm_http_error",
        message: `workflow LLM HTTP ${llmResult.httpStatus ?? "?"}${suffix}${hint ? ` ${hint}` : ""}`,
      };
    }
    if (llmResult.code === "network" || llmResult.code === "aborted") {
      const netHint =
        llmResult.code === "network"
          ? " Check AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL from the worker's network (TLS, DNS, firewall)."
          : "";
      return {
        kind: "error",
        code: llmResult.code === "aborted" ? "llm_timeout" : "llm_network",
        message: `workflow LLM ${llmResult.code === "aborted" ? "timed out" : "unreachable"}${suffix}${netHint}`,
      };
    }
    if (llmResult.code === "json_parse" || llmResult.code === "missing_text_field") {
      return {
        kind: "error",
        code: "llm_bad_response",
        message: `workflow LLM returned unexpected JSON (${llmResult.code})${suffix}`,
      };
    }
    return {
      kind: "error",
      code: "llm_empty",
      message: `workflow LLM returned no usable text (${llmResult.code})${suffix}`,
    };
  }

  const outputText = llmResult.text.trim();
  logWmStepLlmOutput(dispatch, hydrated.preset?.modelId, outputText);

  return {
    kind: "ok",
    outputText,
    agentId: hydrated.agentId,
    modelTaskKey: hydrated.modelTaskKey,
    presetId: hydrated.presetId,
    modelId: hydrated.preset?.modelId,
  };
}
