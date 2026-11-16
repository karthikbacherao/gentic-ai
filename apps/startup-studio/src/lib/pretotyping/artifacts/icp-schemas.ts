import { z } from 'zod';

export const icpModelSchema = z.enum(['B2B', 'B2C', 'B2B2C', 'Marketplace']);
export const icpRowStatusSchema = z.enum([
  'CANDIDATE',
  'REFINED',
  'SELECTED_FINAL',
  'ELIMINATED',
]);

export const buyingCenterSchema = z.object({
  economicBuyer: z.string().min(1),
  dailyUser: z.string().min(1),
  influencer: z.string().min(1),
  blocker: z.string().min(1),
});

export const icpIdSchema = z
  .string()
  .regex(/^ICP-\d{2}[A-C]\.\d$/, 'ICP ID must look like ICP-01A.1');

const PSYCHOGRAPHIC_RE =
  /\b(fear|fears|fearing|ambitious|tech-forward|wants to|feels|anxious|excited|passionate)\b/i;

export function hasPsychographicLanguage(text: string): boolean {
  return PSYCHOGRAPHIC_RE.test(text);
}

export const icpFormatARowSchema = z.object({
  segmentLabel: z.string().min(1),
  icpId: icpIdSchema,
  oneLineStrictDefinition: z.string().min(20).max(500),
  model: icpModelSchema,
  industryVertical: z.string().min(1),
  geo: z.string().min(1),
  firmographicFilters: z.record(z.string()).default({}),
  domainQualifiers: z.record(z.string()).default({}),
  observablePriorBehaviors: z.array(z.string().min(1)).min(2),
  triggerPainAndEvent: z.string().min(1),
  buyingCenter: buyingCenterSchema,
  primaryChannels: z.array(z.string().min(1)).min(2),
  /** Optional while refining; lock requires ≥3 measurable INCLUDE rules. */
  selectionCriteria: z.array(z.string().min(1)).default([]),
  /** Optional while refining; lock requires ≥3 measurable EXCLUDE gates. */
  eliminationCriteria: z.array(z.string().min(1)).default([]),
  auletHxcScore: z.number().min(1).max(5),
  auletRationale: z.string().min(1),
  phase4Signal: z
    .object({
      painConfirmPercent: z.number().optional(),
      n: z.number().optional(),
      note: z.string().optional(),
    })
    .default({}),
  status: icpRowStatusSchema.default('CANDIDATE'),
  eliminationNote: z.string().optional(),
  auditNotes: z.string().optional(),
});

export const icpFormatBRowSchema = z.object({
  icpId: icpIdSchema,
  segmentSubSegment: z.string().min(1),
  oneLineStrictDefinition: z.string().min(20).max(500),
  modelIndustryGeo: z.string().min(1),
  firmographicsAndQualifiers: z.string().min(1),
  observablePriorBehavior: z.string().min(1),
  triggerPainQuantifiedLoss: z.string().min(1),
  buyingCenterMapping: z.string().min(1),
  channelsAndSourcing: z.string().min(1),
  selectionCriteria: z.array(z.string().min(1)).default([]),
  eliminationCriteria: z.array(z.string().min(1)).default([]),
});

export const finalIcpHypothesisSchema = z.object({
  hypothesisId: z.string().min(1),
  icpId: icpIdSchema,
  segmentHook: z.string().min(1),
  assumptionA: z.string().min(1),
  assumptionB: z.string().min(1),
  xyzH1: z.string().min(1),
  xyzH0: z.string().min(1),
  messagingToneCta: z.string().min(1),
  methodologyIvDv: z.string().min(1),
  trafficAndMinN: z.string().min(1),
  passIterateFail: z.string().min(1),
  fatalRisksGuardrail: z.string().min(1),
});

export const processStepValues = [
  'matrix',
  'refine',
  'scoring',
  'final_select',
  'hypotheses',
] as const;

export const processStepSchema = z.enum(processStepValues);

/** Accept legacy `audit` drafts as `refine`. */
export const processStepInputSchema = z.preprocess(
  (value) => (value === 'audit' ? 'refine' : value),
  processStepSchema,
);

export const stage61DraftSchema = z.object({
  processStep: processStepInputSchema.default('matrix'),
  formatA: z.array(icpFormatARowSchema).default([]),
  formatB: z.array(icpFormatBRowSchema).default([]),
  hypotheses: z.array(finalIcpHypothesisSchema).default([]),
  trafficAcknowledgement: z.boolean().default(false),
  executiveMemoMarkdown: z.string().optional(),
});

export type IcpFormatARow = z.infer<typeof icpFormatARowSchema>;
export type IcpFormatBRow = z.infer<typeof icpFormatBRowSchema>;
export type FinalIcpHypothesis = z.infer<typeof finalIcpHypothesisSchema>;
export type Stage61Draft = z.infer<typeof stage61DraftSchema>;
export type ProcessStep = (typeof processStepValues)[number];

export function emptyStage61Draft(): Stage61Draft {
  return {
    processStep: 'matrix',
    formatA: [],
    formatB: [],
    hypotheses: [],
    trafficAcknowledgement: false,
  };
}

export function formatAToFormatB(row: IcpFormatARow): IcpFormatBRow {
  return {
    icpId: row.icpId,
    segmentSubSegment: row.segmentLabel,
    oneLineStrictDefinition: row.oneLineStrictDefinition,
    modelIndustryGeo: `${row.model} · ${row.industryVertical} · ${row.geo}`,
    firmographicsAndQualifiers: [
      ...Object.entries(row.firmographicFilters).map(([k, v]) => `${k}: ${v}`),
      ...Object.entries(row.domainQualifiers).map(([k, v]) => `${k}: ${v}`),
    ].join('; '),
    observablePriorBehavior: row.observablePriorBehaviors.join('; '),
    triggerPainQuantifiedLoss: row.triggerPainAndEvent,
    buyingCenterMapping: `EB: ${row.buyingCenter.economicBuyer}; User: ${row.buyingCenter.dailyUser}; Inf: ${row.buyingCenter.influencer}; Blocker: ${row.buyingCenter.blocker}`,
    channelsAndSourcing: row.primaryChannels.join('; '),
    selectionCriteria: row.selectionCriteria,
    eliminationCriteria: row.eliminationCriteria,
  };
}

export function validateStage61ForLock(draft: Stage61Draft): string | null {
  if (draft.formatA.length < 6) return 'Need at least 6 Format A sub-segment rows';
  if (draft.formatA.length > 9) return 'Format A must have at most 9 rows';
  const finals = draft.formatA.filter((r) => r.status === 'SELECTED_FINAL');
  if (finals.length < 2 || finals.length > 3) {
    return 'Lock exactly 2 or 3 Final ICP candidates (SELECTED_FINAL)';
  }
  if (draft.formatB.length < 2 || draft.formatB.length > 3) {
    return 'Format B must contain 2–3 locked finalists';
  }
  if (draft.formatB.length !== finals.length) {
    return 'Format B length must match SELECTED_FINAL count';
  }
  const finalIds = new Set(finals.map((r) => r.icpId));
  for (const b of draft.formatB) {
    if (!finalIds.has(b.icpId)) return `Format B id ${b.icpId} is not SELECTED_FINAL`;
  }
  for (const row of draft.formatA) {
    if (row.status === 'SELECTED_FINAL') continue;
    if (row.status !== 'ELIMINATED' || !row.eliminationNote?.trim()) {
      return `Row ${row.icpId} needs ELIMINATED status + elimination note`;
    }
  }
  for (const row of [...draft.formatA, ...draft.formatB]) {
    if (hasPsychographicLanguage(row.oneLineStrictDefinition)) {
      return `One-line definition for ${'icpId' in row ? row.icpId : 'row'} still has psychographic language`;
    }
  }
  if (draft.hypotheses.length !== draft.formatB.length) {
    return 'Need one Final ICP Hypothesis per Format B finalist';
  }
  for (const h of draft.hypotheses) {
    if (!finalIds.has(h.icpId)) return `Hypothesis ${h.hypothesisId} maps to unknown ICP`;
  }
  if (!draft.trafficAcknowledgement) {
    return 'Acknowledge traffic / sample-size guidance (N ≥ 93–123 per arm)';
  }
  for (const row of finals) {
    if (row.selectionCriteria.length < 3) {
      return `Finalist ${row.icpId} needs ≥3 Selection Criteria`;
    }
    if (row.eliminationCriteria.length < 3) {
      return `Finalist ${row.icpId} needs ≥3 Elimination Criteria`;
    }
  }
  return null;
}
