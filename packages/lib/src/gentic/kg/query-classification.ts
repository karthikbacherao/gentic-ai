import { z } from 'zod';

export const queryClassificationLabelSchema = z.object({
  kind: z.enum([`intent`, `domain`, `risk`]),
  value: z.string().min(1),
  confidence: z.number().min(0).max(1),
  ruleId: z.string().min(1),
});

export type QueryClassificationLabel = z.infer<
  typeof queryClassificationLabelSchema
>;

export const queryClassificationSchema = z.object({
  labels: z.array(queryClassificationLabelSchema),
  primaryIntent: z.string().min(1),
  classifier: z.enum([`rules`, `llm`, `hybrid`]),
  schemaVersion: z.string().min(1),
});

export type QueryClassification = z.infer<typeof queryClassificationSchema>;

export type ClassifyKnowledgeQueryInput = {
  query: string;
  context?: Record<string, string | number | boolean | null | undefined>;
  role?: string | null;
  schemaVersion?: string;
};

type RuleMatch = {
  kind: QueryClassificationLabel['kind'];
  value: string;
  ruleId: string;
  confidence: number;
  pattern: RegExp;
};

const INTENT_RULES: RuleMatch[] = [
  {
    kind: `intent`,
    value: `troubleshoot`,
    ruleId: `intent.troubleshoot.v1`,
    confidence: 0.88,
    pattern:
      /\b(troubleshoot|fix|error|broken|not working|doesn'?t work|issue|problem|fail|failed|debug)\b/i,
  },
  {
    kind: `intent`,
    value: `how_to`,
    ruleId: `intent.how_to.v1`,
    confidence: 0.85,
    pattern: /\b(how (do|to)|steps? to|guide|tutorial|walkthrough)\b/i,
  },
  {
    kind: `intent`,
    value: `compare`,
    ruleId: `intent.compare.v1`,
    confidence: 0.82,
    pattern: /\b(compare|vs\.?|versus|difference between|better than)\b/i,
  },
  {
    kind: `intent`,
    value: `policy_check`,
    ruleId: `intent.policy_check.v1`,
    confidence: 0.86,
    pattern:
      /\b(policy|compliance|allowed|permitted|regulation|gdpr|hipaa|privacy)\b/i,
  },
  {
    kind: `intent`,
    value: `escalation`,
    ruleId: `intent.escalation.v1`,
    confidence: 0.9,
    pattern: /\b(escalat|urgent|critical|p0|sev[- ]?1|outage)\b/i,
  },
];

const RISK_RULES: RuleMatch[] = [
  {
    kind: `risk`,
    value: `elevated`,
    ruleId: `risk.elevated.v1`,
    confidence: 0.8,
    pattern: /\b(ssn|social security|password|secret|credential|phi|pii)\b/i,
  },
];

/**
 * Deterministic rules classifier for KaaS queries (G5 P1).
 */
export function classifyKnowledgeQuery(
  input: ClassifyKnowledgeQueryInput,
): QueryClassification {
  const q = input.query.trim();
  const labels: QueryClassificationLabel[] = [];

  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(q)) {
      labels.push({
        kind: rule.kind,
        value: rule.value,
        confidence: rule.confidence,
        ruleId: rule.ruleId,
      });
    }
  }

  if (labels.filter((l) => l.kind === `intent`).length === 0) {
    labels.push({
      kind: `intent`,
      value: `general`,
      confidence: 0.55,
      ruleId: `intent.general.v1`,
    });
  }

  for (const rule of RISK_RULES) {
    if (rule.pattern.test(q)) {
      labels.push({
        kind: rule.kind,
        value: rule.value,
        confidence: rule.confidence,
        ruleId: rule.ruleId,
      });
    }
  }

  const ctx = input.context ?? {};
  const domain =
    stringContext(ctx, `domain`) ??
    stringContext(ctx, `product_family`) ??
    stringContext(ctx, `issue_type`);
  if (domain) {
    labels.push({
      kind: `domain`,
      value: sanitizeLabelValue(domain),
      confidence: 0.95,
      ruleId: `context.domain.v1`,
    });
  }

  const riskCtx =
    stringContext(ctx, `risk_class`) ?? stringContext(ctx, `risk_tier`);
  if (riskCtx) {
    labels.push({
      kind: `risk`,
      value: sanitizeLabelValue(riskCtx),
      confidence: 0.95,
      ruleId: `context.risk.v1`,
    });
  }

  const primaryIntent =
    labels.find((l) => l.kind === `intent`)?.value ?? `general`;

  return queryClassificationSchema.parse({
    labels,
    primaryIntent,
    classifier: `rules`,
    schemaVersion: input.schemaVersion ?? `kg-query-classify-p1`,
  });
}

function stringContext(
  ctx: Record<string, string | number | boolean | null | undefined>,
  key: string,
): string | null {
  const v = ctx[key];
  if (typeof v === `string` && v.trim()) {
    return v.trim();
  }
  return null;
}

function sanitizeLabelValue(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, `_`)
    .slice(0, 64);
}

/**
 * Stable classification key for profile lookup (`intent:troubleshoot`).
 */
export function classificationProfileKey(label: QueryClassificationLabel): string {
  return `${label.kind}:${label.value}`;
}
