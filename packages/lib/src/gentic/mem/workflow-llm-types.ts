/**
 * Optional LLM bridge for **`MemService.processWorkflowEvent`** distillation /
 * derivation triggers (`processor: 'llm'` in **`mem-graph.schema`**).
 */

import type { AgentToolDeclaration } from '../registry/agents/schemas';

/** Context for Askable-side integration tool dispatch during WM steps (H28). */
export type WmIntegrationToolContextPayload = {
  tenantId: string;
  connectionId?: string;
  correlationId?: string;
  wmInstanceId?: string;
  wmStepId?: string;
};

export type MemWorkflowLlmRequest = {
  tenantId: string;
  traceId?: string;
  /** Distinguishes mem workflow rows vs WM step execution for provider routing. */
  purpose: 'distillation' | 'derivation' | 'wm_step';
  modelId?: string;
  systemPrompt?: string;
  userPrompt: string;
  temperature?: number;
  maxOutputChars?: number;
  /** When set with `toolContext`, Askable runs a Gemini tool loop and calls tool-dispatch (H28). */
  tools?: AgentToolDeclaration[];
  toolContext?: WmIntegrationToolContextPayload;
};

/** Returns generated prose, or **`undefined`** when the provider skips / fails. */
export type MemWorkflowLlmProvider = (
  req: MemWorkflowLlmRequest,
) => Promise<string | undefined>;
