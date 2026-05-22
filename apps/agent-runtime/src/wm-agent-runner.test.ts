import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@repo/lib/gentic/wm/agent-runtime-entry", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("@repo/lib/gentic/wm/agent-runtime-entry")
  >();
  return {
    ...actual,
    tryHydrateWmDispatchEnvelopeWithPackagedRegistries: vi.fn(),
  };
});

vi.mock("./workflow-llm-provider.js", () => ({
  getWorkflowLlmProviderIfConfigured: vi.fn(),
  callWorkflowLlmWithDiagnostics: vi.fn(),
}));

import {
  INTEGRATION_CRM_AGENT_ID,
  tryHydrateWmDispatchEnvelopeWithPackagedRegistries,
} from "@repo/lib/gentic/wm/agent-runtime-entry";
import {
  callWorkflowLlmWithDiagnostics,
  getWorkflowLlmProviderIfConfigured,
} from "./workflow-llm-provider.js";
import { runWmStepAgent } from "./wm-agent-runner.js";

const baseDispatch = {
  tenantId: "ten-1",
  instanceId: "inst-1",
  workflowInstanceId: "inst-1",
  definitionKey: "wf",
  definitionVersion: "1",
  stepId: "step_a",
  stepOrder: 0,
  stepKind: "sequential" as const,
  taskId: "inst-1:step_a",
  executorAgentId: "gentic:wm:step-executor:v1",
  workflowClass: "TENANT" as const,
  knowledgeSourceScope: { tenantId: "ten-1" },
  policySnapshotRefs: ["wm:policy:empty:v1"],
  agentId: "askable.generic",
  task: { instructions: "Summarize the input." },
};

describe("runWmStepAgent", () => {
  beforeEach(() => {
    vi.mocked(tryHydrateWmDispatchEnvelopeWithPackagedRegistries).mockReset();
    vi.mocked(getWorkflowLlmProviderIfConfigured).mockReset();
    vi.mocked(callWorkflowLlmWithDiagnostics).mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("skips when dispatch has no agentId", async () => {
    const result = await runWmStepAgent({
      ...baseDispatch,
      agentId: undefined,
      task: undefined,
    });
    expect(result).toEqual({ kind: "skipped" });
  });

  it("returns error when LLM provider is not configured", async () => {
    vi.mocked(tryHydrateWmDispatchEnvelopeWithPackagedRegistries).mockReturnValue({
      ok: true,
      hydrated: {
        agentId: "askable.generic",
        agent: {
          version: 1,
          agentId: "askable.generic",
          systemPrompt: "You are helpful.",
          modelByTask: { default: "preset_gemini_3_flash_preview" },
          skillIds: [],
          tools: [],
        },
        skills: [],
        modelTaskKey: "default",
        presetId: "preset_gemini_3_flash_preview",
        preset: {
          provider: "gemini",
          modelId: "gemini-3-flash-preview",
          temperature: 0.3,
        },
      },
    });
    vi.mocked(getWorkflowLlmProviderIfConfigured).mockReturnValue(undefined);

    const result = await runWmStepAgent(baseDispatch);
    expect(result.kind).toBe("error");
    if (result.kind === "error") {
      expect(result.code).toBe("llm_not_configured");
    }
  });

  it("returns ok with model output when hydration and LLM succeed", async () => {
    vi.mocked(tryHydrateWmDispatchEnvelopeWithPackagedRegistries).mockReturnValue({
      ok: true,
      hydrated: {
        agentId: "askable.generic",
        agent: {
          version: 1,
          agentId: "askable.generic",
          systemPrompt: "You are helpful.",
          modelByTask: { default: "preset_gemini_3_flash_preview" },
          skillIds: [],
          tools: [],
        },
        skills: [],
        modelTaskKey: "default",
        presetId: "preset_gemini_3_flash_preview",
        preset: {
          provider: "gemini",
          modelId: "gemini-3-flash-preview",
          temperature: 0.3,
        },
      },
    });
    vi.mocked(getWorkflowLlmProviderIfConfigured).mockReturnValue(async () => "");
    vi.mocked(callWorkflowLlmWithDiagnostics).mockResolvedValue({
      ok: true,
      text: "Step output prose.",
    });

    const result = await runWmStepAgent(baseDispatch);
    expect(result).toMatchObject({
      kind: "ok",
      outputText: "Step output prose.",
      agentId: "askable.generic",
      modelTaskKey: "default",
    });
  });

  it("passes integration tools to workflow LLM for integration CRM agent", async () => {
    vi.mocked(tryHydrateWmDispatchEnvelopeWithPackagedRegistries).mockReturnValue({
      ok: true,
      hydrated: {
        agentId: INTEGRATION_CRM_AGENT_ID,
        agent: {
          version: 1,
          agentId: INTEGRATION_CRM_AGENT_ID,
          systemPrompt: "CRM ops",
          modelByTask: { default: "preset_gemini_3_flash_preview" },
          skillIds: ["tool.crm.read_contacts", "tool.crm.update_contact"],
          tools: [],
        },
        skills: [
          {
            version: 1,
            skillId: "tool.crm.read_contacts",
            tool: { toolId: "crm.contacts.read" },
          },
          {
            version: 1,
            skillId: "tool.crm.update_contact",
            tool: { toolId: "crm.contacts.update" },
          },
        ],
        modelTaskKey: "default",
        presetId: "preset_gemini_3_flash_preview",
        preset: {
          provider: "gemini",
          modelId: "gemini-3-flash-preview",
          temperature: 0.3,
        },
      },
    });
    vi.mocked(getWorkflowLlmProviderIfConfigured).mockReturnValue(async () => "");
    vi.mocked(callWorkflowLlmWithDiagnostics).mockResolvedValue({
      ok: true,
      text: "CRM step done.",
    });

    const dispatch = {
      ...baseDispatch,
      agentId: INTEGRATION_CRM_AGENT_ID,
      task: { instructions: "Read 5 contacts and summarize." },
      stepConfig: { connectionId: "conn-hubspot" },
    };

    await runWmStepAgent(dispatch);

    expect(callWorkflowLlmWithDiagnostics).toHaveBeenCalledWith(
      expect.objectContaining({
        tools: expect.arrayContaining([
          expect.objectContaining({ name: "crm.contacts.read" }),
          expect.objectContaining({ name: "crm.contacts.update" }),
        ]),
        toolContext: expect.objectContaining({
          tenantId: "ten-1",
          connectionId: "conn-hubspot",
          wmInstanceId: "inst-1",
          wmStepId: "step_a",
        }),
      }),
    );
  });
});
