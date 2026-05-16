/**
 * Optional LLM bridge for **`MemService.processWorkflowEvent`** distillation /
 * derivation triggers (`processor: 'llm'` in **`mem-graph.schema`**).
 */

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
};

/** Returns generated prose, or **`undefined`** when the provider skips / fails. */
export type MemWorkflowLlmProvider = (
  req: MemWorkflowLlmRequest,
) => Promise<string | undefined>;
