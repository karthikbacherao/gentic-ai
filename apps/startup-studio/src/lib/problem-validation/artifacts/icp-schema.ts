import { z } from 'zod';
import { EXPERIMENT_IDS, ICP_ARTIFACT_KEY } from './keys';

export { ICP_ARTIFACT_KEY };

/**
 * ICP persona card — sales-ready one-liner definition + firmographic / buying-center fields.
 */
export const icpCandidateSchema = z.object({
  segmentId: z.string().min(1),
  segmentName: z.string().min(1),
  /** One-line ICP definition a sales rep can understand */
  strictDefinition: z.string().min(1),
  lookingFor: z.string().min(1),
  triggerProblem: z.string().min(1),
  solutionHook: z.string().min(1),
  firmographicFilters: z.string().min(1),
  buyingCenterMapping: z.string().min(1),
  observablePriorBehavior: z.string().min(1),
  sourceRefs: z.array(z.string()).default([]),
});

/**
 * ICP hypothesis for a selected (Top-5) segment — generated after persona ranking.
 */
export const icpHypothesisSchema = z.object({
  segmentId: z.string().min(1),
  hypothesisTitle: z.string().min(1),
  personaBackground: z.string().min(1),
  problemMeasurableEffect: z.string().min(1),
  coreAssumption: z.string().min(1),
  h1: z.string().min(1),
  h0: z.string().min(1),
  methodologyParameters: z.string().min(1),
  additionalFatalRisks: z.string().min(1),
});

export const prioritizedSegmentSchema = icpCandidateSchema.extend({
  priorityRank: z.number().int().min(1).max(5),
  experimentId: z.enum(EXPERIMENT_IDS),
  targetInterviewQuota: z.number().int().positive(),
  hypothesis: icpHypothesisSchema,
});

export const stage41IcpArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.2.0'),
  guardrailsActive: z.object({
    lockIdeTab: z.literal(true),
    mandateOutOfNetworkMinRatio: z.number().min(0).max(1).default(0.5),
    interviewFloor: z.number().int().positive(),
  }),
  prioritizedSegments: z.array(prioritizedSegmentSchema).length(5),
  reserveBacklogSegmentIds: z.array(z.string()).default([]),
  totalTargetInterviews: z.number().int().positive(),
  executiveMemoMarkdown: z.string().optional(),
});

export const icpDraftSchema = z.object({
  /** personas → select Top 5 → generate hypotheses → lock */
  step: z.enum(['personas', 'hypotheses']).default('personas'),
  candidates: z.array(icpCandidateSchema).default([]),
  rankedSegmentIds: z.array(z.string()).default([]),
  quotasBySegmentId: z.record(z.string(), z.number().int().nonnegative()).default({}),
  reserveSegmentId: z.string().optional(),
  /** Hypotheses keyed by segmentId for Top-5 selections */
  hypothesesBySegmentId: z.record(z.string(), icpHypothesisSchema).default({}),
});

export type IcpCandidate = z.infer<typeof icpCandidateSchema>;
export type IcpHypothesis = z.infer<typeof icpHypothesisSchema>;
export type PrioritizedSegment = z.infer<typeof prioritizedSegmentSchema>;
export type Stage41IcpArtifact = z.infer<typeof stage41IcpArtifactSchema>;
export type IcpDraft = z.infer<typeof icpDraftSchema>;

export function emptyIcpDraft(): IcpDraft {
  return {
    step: 'personas',
    candidates: [],
    rankedSegmentIds: [],
    quotasBySegmentId: {},
    reserveSegmentId: undefined,
    hypothesesBySegmentId: {},
  };
}
