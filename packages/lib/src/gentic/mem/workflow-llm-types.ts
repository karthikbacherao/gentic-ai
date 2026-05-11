/**
 * Optional LLM bridge for **`MemService.processWorkflowEvent`** distillation /
 * derivation triggers (`processor: 'llm'` in **`mem-graph.schema`**).
 */

export type MemWorkflowLlmRequest = {
  tenantId: string;
  traceId?: string;
  /** Distinguishes distillation rows vs derivation rows for provider routing. */
  purpose: 'distillation' | 'derivation';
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
