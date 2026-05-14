import { createHash } from 'node:crypto';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';

/** Persisted on `AskableWmDefinition.compiledGraphJson` (WM spec §7). */
export const compiledParallelMapSchema = z.object({
  maxShards: z.number().int().positive().max(10_000),
  joinPolicy: z.literal('all_succeeded'),
});

export const compiledStepSchema = z
  .object({
    stepId: z.string().min(1).max(128),
    order: z.number().int().nonnegative(),
    kind: z.enum(['sequential', 'parallelMap', 'human_approval']),
    title: z.string().max(512).optional(),
    parallelMap: compiledParallelMapSchema.optional(),
    /** When `kind` is `human_approval`, optional wall-clock wait before timeout resolution (seconds, max 30d). */
    timeoutSeconds: z.number().int().positive().max(2_592_000).optional(),
    /** When `kind` is `human_approval` and `timeoutSeconds` is set: branch if deadline passes without `HITL_RESOLVED`. Default `reject`. */
    onTimeout: z.enum(['reject', 'approve']).optional(),
  })
  .superRefine((s, ctx) => {
    if (s.kind === 'human_approval' && s.parallelMap !== undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'parallelMap must not be set when kind is human_approval',
        path: ['parallelMap'],
      });
    }
    if (s.kind !== 'human_approval') {
      if (s.timeoutSeconds !== undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'timeoutSeconds is only allowed when kind is human_approval',
          path: ['timeoutSeconds'],
        });
      }
      if (s.onTimeout !== undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'onTimeout is only allowed when kind is human_approval',
          path: ['onTimeout'],
        });
      }
    }
    if (s.kind === 'human_approval' && s.onTimeout !== undefined && s.timeoutSeconds === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'onTimeout requires timeoutSeconds on human_approval steps',
        path: ['onTimeout'],
      });
    }
  });

export const compiledWorkflowGraphSchema = z.object({
  schemaVersion: z.literal(1),
  compilerVersion: z.string().min(1).max(64),
  /** Document the workflow author used: Markdown or plain text. */
  inputFormat: z.enum(['markdown', 'text']),
  steps: z.array(compiledStepSchema),
  sourceSha256: z.string().length(64).optional(),
  /**
   * WM spec **D10** — Phase 1 minimal policy snapshot (default empty object).
   * Persisted on the graph; **`policySnapshotHash`** on **`AskableWmDefinition`** is derived when registering.
   */
  policySnapshot: z.record(z.string(), z.unknown()).default({}),
});

export type CompiledWorkflowGraph = z.infer<typeof compiledWorkflowGraphSchema>;
export type CompileDiagnostic = { level: 'error' | 'warn'; message: string; line?: number };

export const WM_LLM_COMPILER_VERSION = 'wm-llm-v1';

export type WorkflowInputFormat = 'markdown' | 'text' | 'auto';

export function resolveWorkflowInputFormat(
  source: string,
  format: WorkflowInputFormat,
): 'markdown' | 'text' {
  if (format !== 'auto') return format;
  const s = source.trim();
  if (/^#{1,6}\s/m.test(s)) return 'markdown';
  if (/\n\s*[-*+]\s/.test(s) || /\*\*[^*\n]+\*\*/.test(s) || /`[^`\n]+`/.test(s)) return 'markdown';
  if (/^\s*#{1,6}\s/.test(s)) return 'markdown';
  return 'text';
}

function stableStringifyForPolicyHash(value: unknown): string {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringifyForPolicyHash).join(',')}]`;
  if (t === 'object') {
    const o = value as Record<string, unknown>;
    const keys = Object.keys(o).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringifyForPolicyHash(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(String(value));
}

function sha256Hex(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

function makeEmptyCompiledGraph(resolvedFormat: 'markdown' | 'text', source: string): CompiledWorkflowGraph {
  return compiledWorkflowGraphSchema.parse({
    schemaVersion: 1,
    compilerVersion: WM_LLM_COMPILER_VERSION,
    inputFormat: resolvedFormat,
    steps: [],
    sourceSha256: sha256Hex(source),
  });
}

/**
 * SHA-256 hex of **canonical JSON** for **`policySnapshot`** (WM **D10** / **`AskableWmDefinition.policySnapshotHash`**).
 * Empty snapshot hashes to a stable non-empty string so dispatch **`policySnapshotRefs`** can reference it.
 */
export function computePolicySnapshotHashFromCompiledGraph(graph: CompiledWorkflowGraph): string {
  return sha256Hex(stableStringifyForPolicyHash(graph.policySnapshot));
}

function buildCompilerUserPrompt(source: string, resolvedFormat: 'markdown' | 'text'): string {
  const formatLabel = resolvedFormat === 'markdown' ? 'Markdown' : 'plain text (not Markdown)';
  return `The workflow definition below is written in ${formatLabel}. Infer an ordered list of execution steps (sequential workflow). Use kind "parallelMap" only when the author clearly describes fan-out over many independent items (e.g. crawl N URLs, map over a list) and provide maxShards (bounded, max 10000). Use kind "human_approval" when the author clearly requires human sign-off, legal review, or explicit approval before continuing (omit parallelMap on that step). Optionally on human_approval add "timeoutSeconds" (positive integer, max 2592000) when the text specifies a SLA/deadline, and "onTimeout": "reject" | "approve" only when timeoutSeconds is set (default reject if omitted). Otherwise use kind "sequential".

Return ONLY a JSON object (no markdown fences, no commentary) with this exact shape:
{
  "steps": [
    {
      "stepId": "lowercase_snake_case_id",
      "order": 0,
      "kind": "sequential" | "parallelMap" | "human_approval",
      "title": "optional human title",
      "parallelMap": { "maxShards": 50, "joinPolicy": "all_succeeded" },
      "timeoutSeconds": 86400,
      "onTimeout": "reject"
    }
  ]
}

Rules:
- stepId: unique, [a-z][a-z0-9_]*, max 128 chars
- order: 0,1,2,... in execution order
- parallelMap.joinPolicy must be "all_succeeded" when kind is parallelMap; do not set parallelMap on human_approval or plain sequential steps
- Do not set timeoutSeconds/onTimeout on sequential or parallelMap steps
- At least one step unless the text is truly empty of workflow intent; if impossible, return {"steps":[]} and we will surface an error.

---BEGIN_WORKFLOW_SOURCE---
${source}
---END_WORKFLOW_SOURCE---`;
}

const COMPILER_SYSTEM_INSTRUCTION = `You are a workflow compiler for a durable workflow engine. You read workflow definitions (Markdown or plain text) and output strict JSON only. Never include explanations outside JSON.`;

function extractJsonObject(raw: string): unknown {
  const t = raw.trim();
  try {
    return JSON.parse(t);
  } catch {
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence?.[1]) {
      return JSON.parse(fence[1].trim());
    }
    const start = t.indexOf('{');
    const end = t.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(t.slice(start, end + 1));
    }
    throw new Error('No JSON object found in model output');
  }
}

function renumberSteps(steps: CompiledWorkflowGraph['steps']): CompiledWorkflowGraph['steps'] {
  return steps.map((s, i) => ({ ...s, order: i }));
}

export function hasCompileErrors(diagnostics: CompileDiagnostic[]): boolean {
  return diagnostics.some((d) => d.level === 'error');
}

export type CompileWorkflowWithLlmParams = {
  source: string;
  /** How to interpret `source`; `auto` uses light heuristics. */
  inputFormat: WorkflowInputFormat;
  geminiApiKey: string;
  /** Gemini model id, e.g. gemini-2.0-flash */
  model?: string;
};

/**
 * LLM-based workflow compiler: supports **Markdown** and **plain text** definitions.
 * Uses Gemini JSON mode; validates with Zod and normalizes `inputFormat` / hashes for audit.
 */
export async function compileWorkflowWithLlm(
  params: CompileWorkflowWithLlmParams,
): Promise<{ graph: CompiledWorkflowGraph; diagnostics: CompileDiagnostic[] }> {
  const diagnostics: CompileDiagnostic[] = [];
  const resolvedFormat = resolveWorkflowInputFormat(params.source, params.inputFormat);
  const modelId = params.model?.trim() || 'gemini-2.0-flash';

  const genAI = new GoogleGenerativeAI(params.geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction: COMPILER_SYSTEM_INSTRUCTION,
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
    },
  });

  const prompt = buildCompilerUserPrompt(params.source, resolvedFormat);
  let rawText: string;
  try {
    const res = await model.generateContent(prompt);
    rawText = res.response.text()?.trim() ?? '';
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Gemini request failed';
    diagnostics.push({ level: 'error', message: msg });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  if (!rawText) {
    diagnostics.push({ level: 'error', message: 'Gemini returned empty response body' });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  let parsed: unknown;
  try {
    parsed = extractJsonObject(rawText);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid JSON from model';
    diagnostics.push({ level: 'error', message: `LLM output not valid JSON: ${msg}` });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  const stepsUnknown = (parsed as { steps?: unknown }).steps;
  if (!Array.isArray(stepsUnknown)) {
    diagnostics.push({ level: 'error', message: 'LLM JSON must include a "steps" array' });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  const stepResults = z.array(compiledStepSchema).safeParse(stepsUnknown);
  if (!stepResults.success) {
    diagnostics.push({
      level: 'error',
      message: `Step schema validation failed: ${stepResults.error.message}`,
    });
    return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
  }

  const steps = renumberSteps(stepResults.data);
  const seen = new Set<string>();
  for (const s of steps) {
    if (seen.has(s.stepId)) {
      diagnostics.push({ level: 'error', message: `Duplicate stepId from model: ${s.stepId}` });
      return { graph: makeEmptyCompiledGraph(resolvedFormat, params.source), diagnostics };
    }
    seen.add(s.stepId);
  }

  if (steps.length === 0) {
    diagnostics.push({
      level: 'error',
      message: 'Compiler produced no steps; provide a clearer workflow description.',
    });
  }

  const graph: CompiledWorkflowGraph = compiledWorkflowGraphSchema.parse({
    schemaVersion: 1,
    compilerVersion: WM_LLM_COMPILER_VERSION,
    inputFormat: resolvedFormat,
    steps,
    sourceSha256: sha256Hex(params.source),
  });

  return { graph, diagnostics };
}
