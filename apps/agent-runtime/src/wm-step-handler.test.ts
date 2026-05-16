import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./config.js", () => ({
  config: {
    agentRuntimeWmRedisUrl: "redis://127.0.0.1:6379",
    workflowManagerBaseUrl: "http://wm.test",
    workflowManagerBearer: "bearer-test",
  },
}));

vi.mock("@repo/lib/gentic/wm/agent-runtime-entry", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@repo/lib/gentic/wm/agent-runtime-entry")>();
  return {
    ...actual,
    ackWmDispatchMessages: vi.fn().mockResolvedValue(undefined),
    createWmRedisClient: vi.fn(() => ({ quit: vi.fn().mockResolvedValue(undefined) })),
  };
});

vi.mock("./wm-agent-runner.js", () => ({
  runWmStepAgent: vi.fn(),
}));

import { runWmStepAgent } from "./wm-agent-runner.js";
import { processWmStepDispatchJob } from "./wm-step-handler.js";

const dispatchRaw = {
  tenantId: "ten-1",
  instanceId: "inst-1",
  workflowInstanceId: "inst-1",
  definitionKey: "wf",
  definitionVersion: "1",
  stepId: "step_a",
  stepOrder: 0,
  stepKind: "sequential",
  taskId: "inst-1:step_a",
  executorAgentId: "gentic:wm:step-executor:v1",
  workflowClass: "TENANT",
  knowledgeSourceScope: { tenantId: "ten-1" },
  policySnapshotRefs: ["wm:policy:empty:v1"],
  agentId: "askable.generic",
  task: { instructions: "Do the thing." },
};

describe("processWmStepDispatchJob", () => {
  beforeEach(() => {
    vi.mocked(runWmStepAgent).mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => "{}",
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("NAKs when agent run fails due to missing LLM config", async () => {
    vi.mocked(runWmStepAgent).mockResolvedValue({
      kind: "error",
      code: "llm_not_configured",
      message: "missing url",
    });

    const settle = await processWmStepDispatchJob({
      dispatchRaw,
      redis: {
        streamKey: "askable:wm:dispatch:v1",
        groupName: "g",
        entryId: "1-0",
        redisUrl: "redis://127.0.0.1:6379",
      },
    });

    expect(settle).toBe("nak");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("POSTs succeeded completion when agent run is skipped (no agentId)", async () => {
    vi.mocked(runWmStepAgent).mockResolvedValue({ kind: "skipped" });

    const settle = await processWmStepDispatchJob({
      dispatchRaw: { ...dispatchRaw, agentId: undefined, task: undefined },
      redis: {
        streamKey: "askable:wm:dispatch:v1",
        groupName: "g",
        entryId: "2-0",
        redisUrl: "redis://127.0.0.1:6379",
      },
    });

    expect(settle).toBe("ack");
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body.executionStatus).toBe("succeeded");
    const payloadJson = body.payloadJson as Record<string, unknown>;
    expect(payloadJson.agentOutput).toBeUndefined();
  });

  it("POSTs workflow-completions with agentOutput on success", async () => {
    vi.mocked(runWmStepAgent).mockResolvedValue({
      kind: "ok",
      outputText: "Done.",
      agentId: "askable.generic",
      modelTaskKey: "default",
      presetId: "preset_gemini_3_flash_preview",
      modelId: "gemini-3-flash-preview",
    });

    const settle = await processWmStepDispatchJob({
      dispatchRaw,
      redis: {
        streamKey: "askable:wm:dispatch:v1",
        groupName: "g",
        entryId: "99-0",
        redisUrl: "redis://127.0.0.1:6379",
      },
    });

    expect(settle).toBe("ack");
    expect(fetch).toHaveBeenCalledTimes(1);
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body.executionStatus).toBe("succeeded");
    const payloadJson = body.payloadJson as Record<string, unknown>;
    expect(payloadJson.agentOutput).toBe("Done.");
    expect(body.completionDedupeKey).toBe("wm-dispatch-seq:99-0");
  });
});
