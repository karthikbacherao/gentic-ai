import { createHash } from 'node:crypto';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import {
  compiledAgentKnowledgeScopeSchema,
  compiledAgentTaskSchema,
  compiledParallelMapSchema,
} from './wm-dispatch-shared-schemas';
import { enrichCompiledGraphHumanApprovalSteps } from './hitl-step-config';
import { enrichCompiledGraphLeadEmailSendSteps } from './lead-email-send';

/** Persisted on `AskableWmDefinition.compiledGraphJson` (WM spec §7). */
export { compiledParallelMapSchema, compiledAgentTaskSchema, compiledAgentKnowledgeScopeSchema };

/** Declares how workflow instance input/output payloads are interpreted (plain text vs JSON Schema). */
export const workflowIoSchemaDefinitionSchema = z
  .object({
    kind: z.enum(['text', 'json_schema']),
    jsonSchema: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.kind === 'json_schema') {
      if (v.jsonSchema === undefined || typeof v.jsonSchema !== 'object' || Array.isArray(v.jsonSchema)) {
        ctx.addIssue({ code: 'custom', message: 'json_schema requires a jsonSchema object', path: ['jsonSchema'] });
        return;
      }
      if (Object.keys(v.jsonSchema).length === 0) {
        ctx.addIssue({ code: 'custom', message: 'jsonSchema must not be empty', path: ['jsonSchema'] });
      }
    } else if (v.jsonSchema !== undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'jsonSchema is only allowed when kind is json_schema',
        path: ['jsonSchema'],
      });
    }
  });

export type WorkflowIoSchemaDefinition = z.infer<typeof workflowIoSchemaDefinitionSchema>;

const DEFAULT_WORKFLOW_IO: WorkflowIoSchemaDefinition = { kind: 'text' };

export function mergeCompilerWorkflowIo(
  parsedRoot: unknown,
  overrides: { workflowInputSchema?: WorkflowIoSchemaDefinition; workflowOutputSchema?: WorkflowIoSchemaDefinition },
  diagnostics: CompileDiagnostic[],
): { workflowInputSchema: WorkflowIoSchemaDefinition; workflowOutputSchema: WorkflowIoSchemaDefinition } {
  const obj =
    parsedRoot && typeof parsedRoot === 'object' && !Array.isArray(parsedRoot)
      ? (parsedRoot as Record<string, unknown>)
      : {};
  const read = (key: 'inputSchema' | 'outputSchema') => {
    const raw = obj[key];
    if (raw === undefined) return undefined;
    const p = workflowIoSchemaDefinitionSchema.safeParse(raw);
    if (!p.success) {
      diagnostics.push({ level: 'warn', message: `Ignored invalid ${key} from compiler output` });
      return undefined;
    }
    return p.data;
  };
  return {
    workflowInputSchema: overrides.workflowInputSchema ?? read('inputSchema') ?? DEFAULT_WORKFLOW_IO,
    workflowOutputSchema: overrides.workflowOutputSchema ?? read('outputSchema') ?? DEFAULT_WORKFLOW_IO,
  };
}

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
    /**
     * **D1.2** — catalog agent executed for this step; **AgentsRegistry** supplies system prompt, skills, and model presets at runtime.
     * Omitted for legacy graphs compiled before agentic dispatch.
     */
    agentId: z.string().min(1).max(256).optional(),
    /** Required when `agentId` is set; optional otherwise. */
    task: compiledAgentTaskSchema.optional(),
    stepConfig: z.record(z.string(), z.unknown()).optional(),
    knowledgeScope: compiledAgentKnowledgeScopeSchema.optional(),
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
    if (s.agentId !== undefined && s.agentId.length > 0 && s.task === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'task is required when agentId is set (D1.2 agent workflow step)',
        path: ['task'],
      });
    }
    if (s.task !== undefined && (s.agentId === undefined || s.agentId.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'agentId is required when task is set',
        path: ['agentId'],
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
  /** How callers should supply workflow input when starting an instance (default: opaque text). */
  inputSchema: workflowIoSchemaDefinitionSchema.default(DEFAULT_WORKFLOW_IO),
  /** How the engine / UI should interpret workflow completion output (default: opaque text). */
  outputSchema: workflowIoSchemaDefinitionSchema.default(DEFAULT_WORKFLOW_IO),
});

export type CompiledWorkflowGraph = z.infer<typeof compiledWorkflowGraphSchema>;
export type CompiledWorkflowStep = z.infer<typeof compiledStepSchema>;
export type CompileDiagnostic = { level: 'error' | 'warn'; message: string; line?: number };

export const WM_LLM_COMPILER_VERSION = 'wm-llm-v1';

/** Compiler version string when **D1.2** registry tool loop is used (**`compileWorkflowWithRegistryToolLoop`**). */
export const WM_REGISTRY_TOOL_COMPILER_VERSION = 'wm-registry-tools-v1';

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

export function makeEmptyCompiledGraph(resolvedFormat: 'markdown' | 'text', source: string): CompiledWorkflowGraph {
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

export function buildCompilerUserPrompt(
  source: string,
  resolvedFormat: 'markdown' | 'text',
  opts?: { includeAgenticRegistryHints?: boolean },
): string {
  const formatLabel = resolvedFormat === 'markdown' ? 'Markdown' : 'plain text (not Markdown)';
  const agenticBlock = opts?.includeAgenticRegistryHints
    ? `

Optional (**D1.2** — use registry tools first to discover valid **agentId** strings): on **sequential** or **parallelMap** steps you may add:
    "agentId": "<catalog id from AgentsRegistry>",
    "task": { "instructions": "<what this step should do>", "details": { } },
    "stepConfig": { },
    "knowledgeScope": { "allowedCollections": ["optional collection id"] }
Rules for agentic fields: **agentId** and **task** must appear together. For **human_approval** with email reviewers, set **agentId** to **askable.hitl** and **stepConfig.hitl** with **reviewers** (email array), optional **emailSubject**, **requestTitle**, **summary**, **detailHtml**.`
    : '';

  return `The workflow definition below is written in ${formatLabel}. Infer an ordered list of execution steps (sequential workflow). Use kind "parallelMap" only when the author clearly describes fan-out over many independent items (e.g. crawl N URLs, map over a list) and provide maxShards (bounded, max 10000). Use kind "human_approval" when the author clearly requires human sign-off, legal review, or explicit approval before continuing (omit parallelMap on that step). Optionally on human_approval add "timeoutSeconds" (positive integer, max 2592000) when the text specifies a SLA/deadline, and "onTimeout": "reject" | "approve" only when timeoutSeconds is set (default reject if omitted). Otherwise use kind "sequential".${agenticBlock}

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
  ],
  "inputSchema": { "kind": "text" },
  "outputSchema": { "kind": "text" }
}

Optional root fields **inputSchema** and **outputSchema** describe workflow-level I/O. Omit both to default to plain text (\`{ "kind": "text" }\`) for each. Use \`{ "kind": "json_schema", "jsonSchema": { ... } }\` when the workflow clearly defines structured JSON input or output (non-empty JSON Schema object).

Rules:
- stepId: unique, [a-z][a-z0-9_]*, max 128 chars
- order: 0,1,2,... in execution order
- parallelMap.joinPolicy must be "all_succeeded" when kind is parallelMap; do not set parallelMap on human_approval or plain sequential steps
- Do not set timeoutSeconds/onTimeout on sequential or parallelMap steps
- On **human_approval** steps include **agentId** **askable.hitl** and **stepConfig.hitl.reviewers** (email array parsed from the workflow text, especially approval/sign-off lines)
- At least one step unless the text is truly empty of workflow intent; if impossible, return {"steps":[]} and we will surface an error.

---BEGIN_WORKFLOW_SOURCE---
${source}
---END_WORKFLOW_SOURCE---`;
}

export const DEFAULT_WM_COMPILER_SYSTEM_INSTRUCTION = `You are a workflow compiler for a durable workflow engine. You read workflow definitions (Markdown or plain text) and output strict JSON only. Never include explanations outside JSON.`;

const COMPILER_SYSTEM_INSTRUCTION = DEFAULT_WM_COMPILER_SYSTEM_INSTRUCTION;

export function extractJsonObject(raw: string): unknown {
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

export function buildCompiledGraphFromStepsArray(
  stepsUnknown: unknown,
  params: {
    source: string;
    resolvedFormat: 'markdown' | 'text';
    compilerVersion: string;
    workflowInputSchema?: WorkflowIoSchemaDefinition;
    workflowOutputSchema?: WorkflowIoSchemaDefinition;
  },
): { graph: CompiledWorkflowGraph; diagnostics: CompileDiagnostic[] } {
  const diagnostics: CompileDiagnostic[] = [];
  if (!Array.isArray(stepsUnknown)) {
    diagnostics.push({ level: 'error', message: 'Compiler JSON must include a "steps" array' });
    return { graph: makeEmptyCompiledGraph(params.resolvedFormat, params.source), diagnostics };
  }

  const stepResults = z.array(compiledStepSchema).safeParse(stepsUnknown);
  if (!stepResults.success) {
    diagnostics.push({
      level: 'error',
      message: `Step schema validation failed: ${stepResults.error.message}`,
    });
    return { graph: makeEmptyCompiledGraph(params.resolvedFormat, params.source), diagnostics };
  }

  const steps = renumberSteps(stepResults.data);
  const seen = new Set<string>();
  for (const s of steps) {
    if (seen.has(s.stepId)) {
      diagnostics.push({ level: 'error', message: `Duplicate stepId from model: ${s.stepId}` });
      return { graph: makeEmptyCompiledGraph(params.resolvedFormat, params.source), diagnostics };
    }
    seen.add(s.stepId);
  }

  if (steps.length === 0) {
    diagnostics.push({
      level: 'error',
      message: 'Compiler produced no steps; provide a clearer workflow description.',
    });
  }

  const parsedGraph = compiledWorkflowGraphSchema.parse({
    schemaVersion: 1,
    compilerVersion: params.compilerVersion,
    inputFormat: params.resolvedFormat,
    steps,
    sourceSha256: sha256Hex(params.source),
    inputSchema: params.workflowInputSchema ?? DEFAULT_WORKFLOW_IO,
    outputSchema: params.workflowOutputSchema ?? DEFAULT_WORKFLOW_IO,
  });
  const graph = enrichCompiledGraphLeadEmailSendSteps(
    enrichCompiledGraphHumanApprovalSteps(
      parsedGraph as Parameters<typeof enrichCompiledGraphHumanApprovalSteps>[0],
      params.source,
    ),
  ) as CompiledWorkflowGraph;

  return { graph, diagnostics };
}

export function hasCompileErrors(diagnostics: CompileDiagnostic[]): boolean {
  return diagnostics.some((d) => d.level === 'error');
}

export type CompileWorkflowWithLlmParams = {
  source: string;
  /** How to interpret `source`; `auto` uses light heuristics. */
  inputFormat: WorkflowInputFormat;
  geminiApiKey: string;
  /** Gemini model id, e.g. gemini-3-flash-preview */
  model?: string;
  /**
   * **`legacy_json`** — single JSON response (original). **`registry_tools`** — **D1.2** workflow-compiler session with registry tool calls then final JSON (**`compileWorkflowWithRegistryToolLoop`**).
   */
  compilerMode?: 'legacy_json' | 'registry_tools';
  /** Overrides optional root \`inputSchema\` from the model; default \`{ kind: 'text' }\`. */
  workflowInputSchema?: WorkflowIoSchemaDefinition;
  /** Overrides optional root \`outputSchema\` from the model; default \`{ kind: 'text' }\`. */
  workflowOutputSchema?: WorkflowIoSchemaDefinition;
};

/**
 * LLM-based workflow compiler: supports **Markdown** and **plain text** definitions.
 * Uses Gemini JSON mode; validates with Zod and normalizes `inputFormat` / hashes for audit.
 */
export async function compileWorkflowWithLlm(
  params: CompileWorkflowWithLlmParams,
): Promise<{ graph: CompiledWorkflowGraph; diagnostics: CompileDiagnostic[] }> {
  if (params.compilerMode === 'registry_tools') {
    const { compileWorkflowWithRegistryToolLoop } = await import('./compile-workflow-registry-tools');
    return compileWorkflowWithRegistryToolLoop(params);
  }

  const diagnostics: CompileDiagnostic[] = [];
  const resolvedFormat = resolveWorkflowInputFormat(params.source, params.inputFormat);
  const modelId = params.model?.trim() || 'gemini-3-flash-preview';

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
  const io = mergeCompilerWorkflowIo(parsed, params, diagnostics);
  const out = buildCompiledGraphFromStepsArray(stepsUnknown, {
    source: params.source,
    resolvedFormat,
    compilerVersion: WM_LLM_COMPILER_VERSION,
    workflowInputSchema: io.workflowInputSchema,
    workflowOutputSchema: io.workflowOutputSchema,
  });
  return { graph: out.graph, diagnostics: [...diagnostics, ...out.diagnostics] };
}
