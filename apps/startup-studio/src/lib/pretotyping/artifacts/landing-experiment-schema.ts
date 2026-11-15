import { z } from 'zod';

export const isolationModeSchema = z.enum([
  'dedicated_routes',
  'dtr_same_model',
  'mixed',
]);

export const landingExperimentRowSchema = z.object({
  experimentId: z.string().min(1),
  icpId: z.string().min(1),
  hypothesisId: z.string().min(1),
  routeOrUtmPlan: z.string().min(1),
  messagingOutline: z.object({
    hook: z.string().min(1),
    proof: z.string().min(1),
    cta: z.string().min(1),
    tone: z.string().min(1),
  }),
  independentVariable: z.string().min(1),
  dependentVariables: z.array(z.string().min(1)).min(1),
  trafficChannels: z.array(z.string().min(1)).min(1),
  minSampleN: z.number().int().min(93),
  passGate: z.string().min(1),
  iterateGate: z.string().min(1),
  failGate: z.string().min(1),
  linkedRatIds: z.array(z.string()).default([]),
  risksAndGuardrails: z.string().min(1),
  crHighSurveyPlanned: z.boolean(),
  qualitativeFollowUpPlanned: z.boolean(),
});

export const stage62DraftSchema = z.object({
  experiments: z.array(landingExperimentRowSchema).default([]),
  isolationMode: isolationModeSchema.default('dedicated_routes'),
  powerNotes: z.string().default(''),
  executiveMemoMarkdown: z.string().optional(),
});

export type LandingExperimentRow = z.infer<typeof landingExperimentRowSchema>;
export type Stage62Draft = z.infer<typeof stage62DraftSchema>;
export type IsolationMode = z.infer<typeof isolationModeSchema>;

export function emptyStage62Draft(): Stage62Draft {
  return {
    experiments: [],
    isolationMode: 'dedicated_routes',
    powerNotes: '',
  };
}

export function validateStage62ForLock(
  draft: Stage62Draft,
  expectedIcpIds: string[],
): string | null {
  if (expectedIcpIds.length < 2 || expectedIcpIds.length > 3) {
    return 'Stage 6.1 must lock 2–3 final ICPs first';
  }
  if (draft.experiments.length !== expectedIcpIds.length) {
    return 'Every Final ICP needs exactly one experiment row';
  }
  const seen = new Set<string>();
  for (const exp of draft.experiments) {
    if (!expectedIcpIds.includes(exp.icpId)) {
      return `Experiment ${exp.experimentId} references unknown ICP ${exp.icpId}`;
    }
    if (seen.has(exp.icpId)) return `Duplicate experiment for ICP ${exp.icpId}`;
    seen.add(exp.icpId);
    if (!exp.crHighSurveyPlanned || !exp.qualitativeFollowUpPlanned) {
      return `Experiment ${exp.experimentId} must plan CR_High survey + qualitative follow-up`;
    }
    if (exp.minSampleN < 93) {
      return `Experiment ${exp.experimentId} minSampleN must be ≥ 93`;
    }
  }
  for (const id of expectedIcpIds) {
    if (!seen.has(id)) return `Missing experiment for ICP ${id}`;
  }
  if (draft.isolationMode === 'mixed') {
    return 'Blended multi-ICP single-page plans are blocked';
  }
  if (draft.isolationMode === 'dedicated_routes') {
    const routes = draft.experiments.map((e) => e.routeOrUtmPlan.trim().toLowerCase());
    if (new Set(routes).size !== routes.length) {
      return 'Dedicated routes must be unique per ICP';
    }
  }
  if (!draft.powerNotes.trim()) {
    return 'Power / traffic notes are required';
  }
  return null;
}
