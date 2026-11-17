import { z } from 'zod';
import {
  DEFAULT_CREDIT_BUDGET,
  DEFAULT_DAY_CAP,
  daysToCredits,
} from '@/lib/mvp/budget/credits';
import { SCOPING_PATHWAY_IDS } from '@/lib/mvp/pathways/types';
import {
  engDaysTowardBudget,
  sumMustHaveConciergeDays,
  sumMustHaveSoftwareCredits,
  sumMustHaveSoftwareDays,
} from '@/lib/mvp/ruthless/effort-sum';

export const scopingPathwayIdSchema = z.enum(SCOPING_PATHWAY_IDS);
export const priSchema = z.enum(['P0', 'P1', 'P2', 'P3']);
export const sevSchema = z.enum(['Sev-1', 'Sev-2', 'Sev-3', 'Sev-4']);
export const deliveryModeSchema = z.enum(['software', 'concierge', 'hybrid']);
export const moscowSchema = z.enum(['must', 'should', 'could', 'wont']);
export const targetReleaseSchema = z.enum(['v1.0', 'v1.1', 'v2.0']);
export const scopeSignalSchema = z.enum(['keep', 'challenge', 'cut']);

export const riskScoresSchema = z.object({
  value: z.number().min(1).max(5),
  usability: z.number().min(1).max(5),
  feasibility: z.number().min(1).max(5),
  viability: z.number().min(1).max(5),
});

export const featureCandidateSchema = z.object({
  featId: z.string().min(1),
  name: z.string().min(1),
  upstreamIds: z.array(z.string()).default([]),
  valueSummary: z.string().default(''),
  effortDays: z.number().int().min(0).max(90),
  /** Derived from effortDays on save; accepted if present. */
  effortCredits: z.number().min(0).default(0),
  deliveryMode: deliveryModeSchema.default('software'),
  moscow: moscowSchema.default('should'),
  pri: priSchema.default('P2'),
  sev: sevSchema.default('Sev-3'),
  targetRelease: targetReleaseSchema.default('v1.0'),
  journeyIds: z.array(z.string()).default([]),
  scopeSignal: scopeSignalSchema.default('keep'),
  riskScores: riskScoresSchema.optional(),
});

export type FeatureCandidate = {
  featId: string;
  name: string;
  upstreamIds: string[];
  valueSummary: string;
  effortDays: number;
  effortCredits: number;
  deliveryMode: 'software' | 'concierge' | 'hybrid';
  moscow: 'must' | 'should' | 'could' | 'wont';
  pri: 'P0' | 'P1' | 'P2' | 'P3';
  sev: 'Sev-1' | 'Sev-2' | 'Sev-3' | 'Sev-4';
  targetRelease: 'v1.0' | 'v1.1' | 'v2.0';
  journeyIds: string[];
  scopeSignal: 'keep' | 'challenge' | 'cut';
  riskScores?: {
    value: number;
    usability: number;
    feasibility: number;
    viability: number;
  };
};

export const journeyStepSchema = z.object({
  stepId: z.string().min(1),
  label: z.string().min(1),
  conciergeHandoff: z.boolean().optional(),
});

/** Keep legacy step.featId long enough for journey-level migration. */
const journeyStepInputSchema = journeyStepSchema.extend({
  featId: z.string().optional(),
});

const userJourneyObjectSchema = z.object({
  ujId: z.string().min(1),
  persona: z.string().default(''),
  icpId: z.string().optional(),
  buyingCenterRole: z.string().optional(),
  trigger: z.string().default(''),
  steps: z.array(journeyStepInputSchema).min(1).max(10),
  ahaOutcome: z.string().default(''),
  /**
   * Feature IDs this happy-path spans (coverage). Not per-step —
   * shown as chips on the journey card.
   */
  featIds: z.array(z.string()).default([]),
  /** Founder approved this journey for Refine / Final PRD. */
  approved: z.boolean().default(false),
});

export const userJourneySchema = userJourneyObjectSchema.transform((j) => {
  const legacy = j.steps.map((s) => s.featId).filter((id): id is string => Boolean(id));
  const featIds = Array.from(new Set([...(j.featIds || []), ...legacy]));
  const steps = j.steps.map(({ stepId, label, conciergeHandoff }) => ({
    stepId,
    label,
    ...(conciergeHandoff ? { conciergeHandoff: true as const } : {}),
  }));
  return {
    ujId: j.ujId,
    persona: j.persona,
    icpId: j.icpId,
    buyingCenterRole: j.buyingCenterRole,
    trigger: j.trigger,
    steps,
    ahaOutcome: j.ahaOutcome,
    featIds,
    approved: j.approved,
  };
});

export const fourRiskItemSchema = z.object({
  ok: z.boolean().default(false),
  notes: z.string().default(''),
});

export const landingPromiseClaimSchema = z.object({
  id: z.string().min(1),
  claim: z.string().min(1),
  sourceExpId: z.string().optional(),
  sourceCopyField: z.string().optional(),
});

export const boundaryProcessStepSchema = z.enum([
  'explainer_frameworks',
  'select_pathway',
  'calibrate',
  'four_risks',
  'confirm_budget',
]);

export const stage711BoundaryDraftSchema = z.object({
  processStep: boundaryProcessStepSchema.default('explainer_frameworks'),
  pathwayId: scopingPathwayIdSchema.default('S1'),
  wedgeStatement: z.string().default(''),
  verticalSliceStatement: z.string().default(''),
  validatedLearningGoal: z.string().default(''),
  creditBudget: z.number().int().min(1).max(100).default(DEFAULT_CREDIT_BUDGET),
  buildCapDays: z.number().int().min(1).max(45).default(DEFAULT_DAY_CAP),
  founderArchetype: z
    .enum(['technical', 'domain', 'growth', 'serial', 'unknown'])
    .default('unknown'),
  personaGuardrailsApplied: z.array(z.string()).default([]),
  fourRisks: z
    .object({
      value: fourRiskItemSchema.default({ ok: false, notes: '' }),
      usability: fourRiskItemSchema.default({ ok: false, notes: '' }),
      feasibility: fourRiskItemSchema.default({ ok: false, notes: '' }),
      viability: fourRiskItemSchema.default({ ok: false, notes: '' }),
    })
    .default({
      value: { ok: false, notes: '' },
      usability: { ok: false, notes: '' },
      feasibility: { ok: false, notes: '' },
      viability: { ok: false, notes: '' },
    }),
  landingPromiseClaims: z.array(landingPromiseClaimSchema).default([]),
  executiveMemoMarkdown: z.string().optional(),
  crHighPassWarn: z.boolean().optional(),
});

export const candidatesProcessStepSchema = z.enum([
  'edit_candidates',
  'draft_journeys',
  'shortlist_features',
]);

export const stage712CandidatesDraftSchema = z.object({
  processStep: candidatesProcessStepSchema.default('draft_journeys'),
  pathwayId: scopingPathwayIdSchema.default('S1'),
  features: z.array(featureCandidateSchema).default([]),
  journeys: z.array(userJourneySchema).default([]),
  ratCoverage: z
    .array(
      z.object({
        ratId: z.string(),
        featIds: z.array(z.string()),
      }),
    )
    .optional(),
  executiveMemoMarkdown: z.string().optional(),
});

export const crackCheckScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(['blocker', 'warn', 'info']).default('warn'),
  description: z.string(),
  relatedFeatIds: z.array(z.string()).default([]),
  relatedUjIds: z.array(z.string()).default([]),
  resolved: z.boolean().default(false),
});

export const ruthlessProcessStepSchema = z.enum([
  'moscow',
  'effort_meter',
  'crack_check',
  'approve_cuts',
]);

export const stage713ScopeReductionDraftSchema = z.object({
  processStep: ruthlessProcessStepSchema.default('moscow'),
  pathwayId: scopingPathwayIdSchema.default('S1'),
  features: z.array(featureCandidateSchema).default([]),
  mustHaveSoftwareDays: z.number().default(0),
  mustHaveSoftwareCredits: z.number().default(0),
  mustHaveConciergeDays: z.number().default(0),
  effectiveCapDays: z.number().default(DEFAULT_DAY_CAP),
  effectiveCreditBudget: z.number().default(DEFAULT_CREDIT_BUDGET),
  withinCap: z.boolean().default(true),
  crackChecks: z.array(crackCheckScenarioSchema).default([]),
  cutRationaleByFeatId: z.record(z.string(), z.string()).default({}),
});

export const phase71MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  pathwayId: scopingPathwayIdSchema,
  releaseName: z.string().min(1),
  beachheadIcpIds: z.array(z.string()).default([]),
  creditBudget: z.number(),
  buildTimeBoxDays: z.number(),
  activationGoals: z.array(z.string()).default([]),
  retentionGoals: z.array(z.string()).default([]),
  explicitNonGoals: z.array(z.string()).default([]),
  journeys: z.array(userJourneySchema).default([]),
  features: z.array(featureCandidateSchema).default([]),
  nfr: z.object({
    accuracyNotes: z.string().optional(),
    unitEconomicsCeiling: z.string().optional(),
    securityNotes: z.string().optional(),
    telemetryEvents: z
      .array(z.object({ event: z.string(), purpose: z.string() }))
      .default([]),
  }),
  phase72Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('soft_launch'),
  }),
  lockIdeTabRemainsActive: z.boolean().default(true),
  startBuildRequired: z.literal(true),
  lockedAt: z.string(),
  executiveMemoMarkdown: z.string().optional(),
  prdMarkdown: z.string().optional(),
});

export const prdProcessStepSchema = z.enum([
  'edit_prd',
  'release_goals',
  'approve_features',
  'validate',
  'lock',
]);

export const prdDraftSchema = z.object({
  processStep: prdProcessStepSchema.default('release_goals'),
  pathwayId: scopingPathwayIdSchema.default('S1'),
  releaseName: z.string().default('MVP v1.0'),
  beachheadIcpIds: z.array(z.string()).default([]),
  creditBudget: z.number().default(DEFAULT_CREDIT_BUDGET),
  buildTimeBoxDays: z.number().default(DEFAULT_DAY_CAP),
  activationGoals: z.array(z.string()).default([]),
  retentionGoals: z.array(z.string()).default([]),
  explicitNonGoals: z.array(z.string()).default([]),
  journeys: z.array(userJourneySchema).default([]),
  features: z.array(featureCandidateSchema).default([]),
  nfr: z
    .object({
      accuracyNotes: z.string().optional(),
      unitEconomicsCeiling: z.string().optional(),
      securityNotes: z.string().optional(),
      telemetryEvents: z
        .array(z.object({ event: z.string(), purpose: z.string() }))
        .default([]),
    })
    .default({ telemetryEvents: [] }),
  executiveMemoMarkdown: z.string().optional(),
  prdMarkdown: z.string().optional(),
  /** Temporary: skip landing-promise Must-Have parity on Final PRD lock. */
  bypassLandingPromiseCheck: z.boolean().default(false),
});

export type UserJourney = {
  ujId: string;
  persona: string;
  icpId?: string;
  buyingCenterRole?: string;
  trigger: string;
  steps: Array<{
    stepId: string;
    label: string;
    conciergeHandoff?: boolean;
  }>;
  ahaOutcome: string;
  /** Feature IDs this journey spans (chip labels / Must-Have coverage). */
  featIds: string[];
  approved?: boolean;
};
export type CrackCheckScenario = {
  id: string;
  title: string;
  severity: 'blocker' | 'warn' | 'info';
  description: string;
  relatedFeatIds: string[];
  relatedUjIds: string[];
  resolved: boolean;
};
export type Stage711BoundaryDraft = {
  processStep: z.infer<typeof boundaryProcessStepSchema>;
  pathwayId: z.infer<typeof scopingPathwayIdSchema>;
  wedgeStatement: string;
  verticalSliceStatement: string;
  validatedLearningGoal: string;
  creditBudget: number;
  buildCapDays: number;
  founderArchetype: 'technical' | 'domain' | 'growth' | 'serial' | 'unknown';
  personaGuardrailsApplied: string[];
  fourRisks: {
    value: { ok: boolean; notes: string };
    usability: { ok: boolean; notes: string };
    feasibility: { ok: boolean; notes: string };
    viability: { ok: boolean; notes: string };
  };
  landingPromiseClaims: Array<{
    id: string;
    claim: string;
    sourceExpId?: string;
    sourceCopyField?: string;
  }>;
  executiveMemoMarkdown?: string;
  crHighPassWarn?: boolean;
};
export type Stage712CandidatesDraft = {
  processStep: z.infer<typeof candidatesProcessStepSchema>;
  pathwayId: z.infer<typeof scopingPathwayIdSchema>;
  features: FeatureCandidate[];
  journeys: UserJourney[];
  ratCoverage?: Array<{ ratId: string; featIds: string[] }>;
  executiveMemoMarkdown?: string;
};
export type Stage713ScopeReductionDraft = {
  processStep: z.infer<typeof ruthlessProcessStepSchema>;
  pathwayId: z.infer<typeof scopingPathwayIdSchema>;
  features: FeatureCandidate[];
  mustHaveSoftwareDays: number;
  mustHaveSoftwareCredits: number;
  mustHaveConciergeDays: number;
  effectiveCapDays: number;
  effectiveCreditBudget: number;
  withinCap: boolean;
  crackChecks: CrackCheckScenario[];
  cutRationaleByFeatId: Record<string, string>;
};
export type Phase71Master = z.infer<typeof phase71MasterSchema>;
export type PrdDraft = {
  processStep: z.infer<typeof prdProcessStepSchema>;
  pathwayId: z.infer<typeof scopingPathwayIdSchema>;
  releaseName: string;
  beachheadIcpIds: string[];
  creditBudget: number;
  buildTimeBoxDays: number;
  activationGoals: string[];
  retentionGoals: string[];
  explicitNonGoals: string[];
  journeys: UserJourney[];
  features: FeatureCandidate[];
  nfr: {
    accuracyNotes?: string;
    unitEconomicsCeiling?: string;
    securityNotes?: string;
    telemetryEvents: Array<{ event: string; purpose: string }>;
  };
  executiveMemoMarkdown?: string;
  prdMarkdown?: string;
  /** Temporary: skip landing-promise Must-Have parity on Final PRD lock. */
  bypassLandingPromiseCheck?: boolean;
};

/** Shortlist in Candidates = keep for Refine (not cut). */
export function isFeatureShortlisted(f: FeatureCandidate): boolean {
  return f.scopeSignal !== 'cut';
}

export function shortlistedFeatures(features: FeatureCandidate[]): FeatureCandidate[] {
  return features.filter(isFeatureShortlisted);
}

export function approvedJourneys(journeys: UserJourney[]): UserJourney[] {
  return journeys.filter((j) => Boolean(j.approved));
}

/** Collect feature IDs spanned by journeys (journey-level featIds). */
export function coveredFeatIdsFromJourneys(journeys: UserJourney[]): Set<string> {
  const covered = new Set<string>();
  for (const uj of journeys) {
    for (const id of uj.featIds || []) {
      if (id) covered.add(id);
    }
  }
  return covered;
}

type LegacyJourneyStep = {
  stepId: string;
  label: string;
  featId?: string;
  conciergeHandoff?: boolean;
};

type LegacyUserJourney = {
  ujId: string;
  persona?: string;
  icpId?: string;
  buyingCenterRole?: string;
  trigger?: string;
  steps?: LegacyJourneyStep[];
  ahaOutcome?: string;
  featIds?: string[];
  approved?: boolean;
};

/**
 * Migrate legacy step.featId onto journey.featIds and strip per-step links.
 * Safe to run on every read / AI payload.
 */
export function normalizeUserJourney(raw: LegacyUserJourney): UserJourney {
  const legacy: string[] = [];
  const steps = (raw.steps || []).map((s) => {
    if (s.featId) legacy.push(s.featId);
    return {
      stepId: s.stepId,
      label: s.label,
      ...(s.conciergeHandoff ? { conciergeHandoff: true as const } : {}),
    };
  });
  const featIds = Array.from(
    new Set([...(raw.featIds || []), ...legacy].map((id) => String(id || '').trim()).filter(Boolean)),
  );
  return {
    ujId: raw.ujId,
    persona: raw.persona || '',
    icpId: raw.icpId,
    buyingCenterRole: raw.buyingCenterRole,
    trigger: raw.trigger || '',
    steps:
      steps.length > 0
        ? steps
        : [{ stepId: `${raw.ujId || 'UJ'}-S1`, label: 'Complete core workflow' }],
    ahaOutcome: raw.ahaOutcome || '',
    featIds,
    approved: Boolean(raw.approved),
  };
}

export function normalizeUserJourneys(journeys: LegacyUserJourney[]): UserJourney[] {
  return (journeys || []).map((j) => normalizeUserJourney(j));
}

export function toggleFeatureShortlist(f: FeatureCandidate): FeatureCandidate {
  if (f.scopeSignal === 'cut') {
    return { ...f, scopeSignal: 'keep' };
  }
  return { ...f, scopeSignal: 'cut' };
}
export type Pri = z.infer<typeof priSchema>;
export type Sev = z.infer<typeof sevSchema>;

export function emptyStage711Draft(): Stage711BoundaryDraft {
  return stage711BoundaryDraftSchema.parse({}) as Stage711BoundaryDraft;
}

export function emptyStage712Draft(): Stage712CandidatesDraft {
  return stage712CandidatesDraftSchema.parse({}) as Stage712CandidatesDraft;
}

export function emptyStage713Draft(): Stage713ScopeReductionDraft {
  return stage713ScopeReductionDraftSchema.parse({}) as Stage713ScopeReductionDraft;
}

export function emptyPrdDraft(): PrdDraft {
  return prdDraftSchema.parse({}) as PrdDraft;
}

export function recomputeFeatureCredits(features: FeatureCandidate[]): FeatureCandidate[] {
  return features.map((f) => ({
    ...f,
    effortCredits: daysToCredits(f.effortDays),
  }));
}

export function recomputeScopeMeter(
  features: FeatureCandidate[],
  caps: { buildCapDays: number; creditBudget: number },
): Pick<
  Stage713ScopeReductionDraft,
  | 'mustHaveSoftwareDays'
  | 'mustHaveSoftwareCredits'
  | 'mustHaveConciergeDays'
  | 'effectiveCapDays'
  | 'effectiveCreditBudget'
  | 'withinCap'
> {
  const mustHaveSoftwareDays = sumMustHaveSoftwareDays(features);
  const mustHaveSoftwareCredits = sumMustHaveSoftwareCredits(features);
  return {
    mustHaveSoftwareDays,
    mustHaveSoftwareCredits,
    mustHaveConciergeDays: sumMustHaveConciergeDays(features),
    effectiveCapDays: caps.buildCapDays,
    effectiveCreditBudget: caps.creditBudget,
    withinCap:
      mustHaveSoftwareDays <= caps.buildCapDays &&
      mustHaveSoftwareCredits <= caps.creditBudget,
  };
}

export function validateStage711ForLock(draft: Stage711BoundaryDraft): string | null {
  if (!draft.pathwayId) return 'Select a scoping pathway (S1–S4)';
  if (!draft.wedgeStatement.trim()) return 'Wedge statement is required';
  if (!draft.validatedLearningGoal.trim()) return 'Validated learning goal is required';
  const risks = draft.fourRisks;
  if (!risks.value.ok || !risks.usability.ok || !risks.feasibility.ok || !risks.viability.ok) {
    return 'Review all four Cagan risks (mark each OK)';
  }
  if (draft.buildCapDays < 1 || draft.buildCapDays > DEFAULT_DAY_CAP) {
    return `Build cap must be 1–${DEFAULT_DAY_CAP} days`;
  }
  if (draft.creditBudget < 1 || draft.creditBudget > DEFAULT_CREDIT_BUDGET) {
    return `Credit budget must be 1–${DEFAULT_CREDIT_BUDGET}`;
  }
  return null;
}

export function validateStage712ForLock(draft: Stage712CandidatesDraft): string | null {
  if (!draft.features.length) return 'Generate at least one feature candidate';
  if (draft.journeys.length < 1) return 'Add at least one user journey';
  if (draft.journeys.length > 4) return 'Hard max is 4 user journeys';
  const kept = shortlistedFeatures(draft.features);
  if (!kept.length) return 'Shortlist at least one feature for Refine';
  const journeys = approvedJourneys(draft.journeys);
  if (!journeys.length) return 'Approve at least one user journey';
  for (const f of kept) {
    if (!f.featId || !f.name.trim()) return 'Every shortlisted feature needs an id and name';
    if (f.effortDays < 0) return `Invalid effortDays on ${f.featId}`;
    if (Math.abs(f.effortCredits - daysToCredits(f.effortDays)) > 0.05) {
      return `effortCredits out of sync for ${f.featId}`;
    }
  }
  const mustIds = new Set(
    kept.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0').map((f) => f.featId),
  );
  const covered = coveredFeatIdsFromJourneys(journeys);
  if (mustIds.size === 0) {
    if (![...kept].some((f) => covered.has(f.featId))) {
      return 'Tag at least one shortlisted feature onto an approved journey (feature chips)';
    }
    return null;
  }
  for (const id of mustIds) {
    if (!covered.has(id)) {
      return `Must-Have ${id} is not tagged on any approved journey`;
    }
  }
  return null;
}

export function validateStage713ForLock(
  draft: Stage713ScopeReductionDraft,
  boundary: Stage711BoundaryDraft,
): string | null {
  const meter = recomputeScopeMeter(draft.features, {
    buildCapDays: boundary.buildCapDays,
    creditBudget: boundary.creditBudget,
  });
  if (!meter.withinCap) {
    return `Must-Have software ${meter.mustHaveSoftwareDays}d / ${meter.mustHaveSoftwareCredits} credits exceeds budget ${boundary.buildCapDays}d / ${boundary.creditBudget} credits`;
  }
  for (const f of draft.features) {
    if ((f.moscow === 'wont' || f.scopeSignal === 'cut') && f.targetRelease === 'v1.0') {
      const rationale = draft.cutRationaleByFeatId[f.featId];
      if (!rationale?.trim() && f.moscow === 'wont') {
        // Cuts from Must → Won't should have rationale when they were landing promises
      }
    }
  }
  return null;
}

export function landingPromisesCovered(
  features: FeatureCandidate[],
  claims: Stage711BoundaryDraft['landingPromiseClaims'],
): boolean {
  if (!claims.length) return true;
  const mustUpstream = new Set(
    features
      .filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0')
      .flatMap((f) => f.upstreamIds),
  );
  return claims.every((c) => mustUpstream.has(c.id) || mustUpstream.has(`landing:${c.id}`));
}

export function validatePrdForLock(
  draft: PrdDraft,
  boundary: Stage711BoundaryDraft,
): string | null {
  if (!draft.releaseName.trim()) return 'Release name is required';
  if (!draft.features.length) return 'PRD features missing';
  if (!draft.journeys.length) return 'PRD journeys missing';
  const meter = recomputeScopeMeter(draft.features, {
    buildCapDays: draft.buildTimeBoxDays || boundary.buildCapDays,
    creditBudget: draft.creditBudget || boundary.creditBudget,
  });
  if (!meter.withinCap) {
    return `Over budget: ${meter.mustHaveSoftwareDays}d / ${meter.mustHaveSoftwareCredits} credits`;
  }
  // TODO(mvp-parity): remove bypass once Candidates/Refine keep landing claim ids on Must-Have upstreamIds.
  if (
    !draft.bypassLandingPromiseCheck &&
    !landingPromisesCovered(draft.features, boundary.landingPromiseClaims)
  ) {
    return 'Landing-page promise claims must remain Must-Have (or demote in Refine with coverage)';
  }
  // Final PRD journeys are already the approved set — do not re-require Candidates
  // `approved` flags (they may be omitted after seeding from locked candidates).
  for (const f of draft.features) {
    if (!f.featId || !f.name.trim()) return 'Every feature needs an id and name';
  }
  const mustIds = new Set(
    draft.features
      .filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0')
      .map((f) => f.featId),
  );
  if (mustIds.size === 0) return 'At least one Must-Have v1.0 feature is required';
  const covered = coveredFeatIdsFromJourneys(draft.journeys);
  for (const id of mustIds) {
    if (!covered.has(id)) {
      return `Must-Have ${id} is not tagged on any journey`;
    }
  }
  return null;
}

/** Re-export for callers that only need budget math on a feature. */
export { engDaysTowardBudget, daysToCredits };
