import { z } from 'zod';
import { normalizeLeadEmailPlainBody } from './lead-email-body-format';
import { WM_HITL_SYSTEM_AGENT_ID } from './hitl-constants';

const EMAIL_IN_TEXT_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/**
 * **`human_approval`** step **`stepConfig.hitl`** — reviewer list and optional email copy.
 * Used by **`askable.hitl`** when sending approval mail and by WM notify webhooks.
 */
export const hitlStepConfigSchema = z
  .object({
    reviewers: z.array(z.string().email()).min(1).max(32),
    emailSubject: z.string().min(1).max(512).optional(),
    requestTitle: z.string().min(1).max(256).optional(),
    summary: z.string().max(16_000).optional(),
    detailHtml: z.string().max(64_000).optional(),
    /** Plaintext body to show reviewers (e.g. prior step **`agentOutput`** / draft email). */
    approvalDraft: z.string().max(64_000).optional(),
  })
  .strict();

export type HitlStepConfig = z.infer<typeof hitlStepConfigSchema>;

export type HumanApprovalEnrichableStep = {
  stepId?: string;
  kind?: string;
  title?: string;
  stepConfig?: Record<string, unknown>;
  task?: { instructions?: string; details?: Record<string, unknown> };
  agentId?: string;
};

/** Extract valid reviewer emails from free text (step titles, workflow source, instance input). */
export function inferHitlReviewersFromTexts(texts: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const text of texts) {
    const t = text?.trim();
    if (!t) continue;
    const matches = t.match(EMAIL_IN_TEXT_RE) ?? [];
    for (const raw of matches) {
      const email = raw.toLowerCase();
      const ok = z.string().email().safeParse(email);
      if (ok.success && !seen.has(email)) {
        seen.add(email);
        out.push(email);
      }
    }
  }
  return out.slice(0, 32);
}

/** Prefer lines that mention approval; fall back to step title or full source. */
export function hitlReviewerContextTextsFromSource(
  sourceMarkdown: string | null | undefined,
  stepTitle?: string,
): string[] {
  const md = sourceMarkdown?.trim();
  if (!md) return stepTitle?.trim() ? [stepTitle.trim()] : [];
  const approvalLines = md.split(/\n/).filter((line) => /approv/i.test(line));
  if (approvalLines.length > 0) return approvalLines;
  if (stepTitle?.trim()) return [stepTitle.trim()];
  return [md];
}

export function wmHitlFallbackTextsFromInput(
  inputPayloadJson: Record<string, unknown> | undefined,
): string[] {
  if (!inputPayloadJson) return [];
  const texts: string[] = [];
  for (const v of Object.values(inputPayloadJson)) {
    if (typeof v === 'string' && v.trim()) texts.push(v.trim());
    else if (v !== null && v !== undefined && typeof v === 'object') {
      texts.push(JSON.stringify(v));
    }
  }
  return texts;
}

/** Texts used when enriching dispatch / notify for a human_approval step. */
export function wmHitlDispatchFallbackTexts(params: {
  sourceMarkdown?: string | null;
  stepTitle?: string;
  inputPayloadJson?: Record<string, unknown>;
}): string[] {
  return [
    ...hitlReviewerContextTextsFromSource(params.sourceMarkdown, params.stepTitle),
    ...wmHitlFallbackTextsFromInput(params.inputPayloadJson),
  ];
}

/**
 * When the compiler omitted **`stepConfig.hitl`**, infer **`reviewers`** from titles, tasks, and workflow source.
 */
export function enrichHumanApprovalStepConfig(
  step: HumanApprovalEnrichableStep,
  extraTexts?: string[],
): Record<string, unknown> | undefined {
  if (step.kind !== 'human_approval') return step.stepConfig;

  const parsed = parseHitlStepConfig(step.stepConfig);
  if (!('error' in parsed)) return step.stepConfig;

  const detailText =
    step.task?.details !== undefined ? JSON.stringify(step.task.details) : undefined;
  const reviewers = inferHitlReviewersFromTexts([
    step.title,
    step.task?.instructions,
    detailText,
    ...(extraTexts ?? []),
  ]);
  if (reviewers.length === 0) return step.stepConfig;

  const priorHitl =
    step.stepConfig?.hitl !== null &&
    typeof step.stepConfig?.hitl === 'object' &&
    !Array.isArray(step.stepConfig.hitl)
      ? (step.stepConfig.hitl as Record<string, unknown>)
      : {};

  return {
    ...step.stepConfig,
    hitl: {
      ...priorHitl,
      reviewers,
    },
  };
}

export function enrichCompiledGraphHumanApprovalSteps<T extends { steps: HumanApprovalEnrichableStep[] }>(
  graph: T,
  source: string,
): T {
  const steps = graph.steps.map((step) => {
    if (step.kind !== 'human_approval') return step;
    const stepConfig = enrichHumanApprovalStepConfig(
      step,
      hitlReviewerContextTextsFromSource(source, step.title),
    );
    if (!stepConfig || stepConfig === step.stepConfig) return step;
    return {
      ...step,
      stepConfig,
      agentId: step.agentId ?? WM_HITL_SYSTEM_AGENT_ID,
    };
  });
  return { ...graph, steps };
}

function escapeHtmlForHitlDraft(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Read **`agentOutput`** from a **`STEP_COMPLETED`** transition payload. */
export function pickAgentOutputFromTransitionPayload(payloadJson: unknown): string | undefined {
  if (!payloadJson || typeof payloadJson !== 'object' || Array.isArray(payloadJson)) {
    return undefined;
  }
  const out = (payloadJson as Record<string, unknown>).agentOutput;
  if (typeof out !== 'string') return undefined;
  const t = out.trim();
  return t.length > 0 ? t : undefined;
}

/**
 * Attach prior-step draft text for reviewer email when **`stepConfig.hitl`** has no **`detailHtml`** yet.
 */
export function mergeHitlApprovalDraftIntoStepConfig(
  stepConfig: Record<string, unknown> | undefined,
  approvalDraft: string | undefined,
): Record<string, unknown> | undefined {
  const draft = approvalDraft?.trim() ? normalizeLeadEmailPlainBody(approvalDraft) : undefined;
  if (!draft) return stepConfig;

  const hitlRaw = stepConfig?.hitl;
  const hitl =
    hitlRaw !== null && typeof hitlRaw === 'object' && !Array.isArray(hitlRaw)
      ? { ...(hitlRaw as Record<string, unknown>) }
      : {};

  if (typeof hitl.approvalDraft === 'string' && hitl.approvalDraft.trim()) {
    return stepConfig;
  }
  if (typeof hitl.detailHtml === 'string' && hitl.detailHtml.trim()) {
    return stepConfig;
  }

  hitl.approvalDraft = draft;
  if (!hitl.summary) {
    hitl.summary = 'Please review the draft below before approving or denying.';
  }
  hitl.detailHtml = [
    '<h3 style="margin:0 0 8px;font-size:14px;color:#333;">Draft to approve</h3>',
    `<pre style="white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Menlo,monospace;font-size:13px;line-height:1.5;margin:0;color:#222;">${escapeHtmlForHitlDraft(draft)}</pre>`,
  ].join('');

  return { ...stepConfig, hitl };
}

export function resolveHitlStepConfigForDispatch(params: {
  stepConfig?: Record<string, unknown>;
  task?: { instructions?: string; details?: unknown };
  inputPayloadJson?: Record<string, unknown>;
}): HitlStepConfig | { error: string } {
  const enriched = enrichHumanApprovalStepConfig(
    {
      kind: 'human_approval',
      stepConfig: params.stepConfig,
      task: params.task as HumanApprovalEnrichableStep['task'],
    },
    wmHitlFallbackTextsFromInput(params.inputPayloadJson),
  );
  return parseHitlStepConfig(enriched);
}

export function parseHitlStepConfig(
  stepConfig: Record<string, unknown> | undefined,
): HitlStepConfig | { error: string } {
  if (!stepConfig || typeof stepConfig !== 'object') {
    return { error: 'missing_stepConfig' };
  }
  const raw = stepConfig.hitl;
  if (raw === undefined) {
    const legacyReviewers = stepConfig.reviewers;
    if (Array.isArray(legacyReviewers) && legacyReviewers.length > 0) {
      const parsed = hitlStepConfigSchema.safeParse({ reviewers: legacyReviewers });
      return parsed.success ? parsed.data : { error: parsed.error.message };
    }
    return { error: 'missing_hitl_block' };
  }
  const parsed = hitlStepConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : { error: parsed.error.message };
}

export function hitlNotifyFieldsFromStepConfig(
  stepConfig: Record<string, unknown> | undefined,
  opts?: { fallbackTexts?: string[] },
): {
  reviewers?: string[];
  emailSubject?: string;
  requestTitle?: string;
  summary?: string;
} {
  const enriched =
    opts?.fallbackTexts?.length
      ? enrichHumanApprovalStepConfig({ kind: 'human_approval', stepConfig }, opts.fallbackTexts)
      : stepConfig;
  const parsed = parseHitlStepConfig(enriched);
  if ('error' in parsed) return {};
  return {
    reviewers: parsed.reviewers,
    emailSubject: parsed.emailSubject,
    requestTitle: parsed.requestTitle,
    summary: parsed.summary,
  };
}
