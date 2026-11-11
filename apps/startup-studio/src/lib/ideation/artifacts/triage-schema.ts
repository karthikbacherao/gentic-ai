import { z } from 'zod';
import { IDEATION_ARTIFACT_KEYS, SHORTLIST_MAX, SHORTLIST_MIN } from './keys';

export const triageVectorScoresSchema = z.object({
  painSeverity: z.number().min(1).max(10),
  frequency: z.number().min(1).max(10),
  wtpAcv: z.number().min(1).max(10),
  founderFit: z.number().min(1).max(10),
});

export const scoredIdeaSchema = z.object({
  ideaId: z.string(),
  title: z.string(),
  vectors: triageVectorScoresSchema,
  composite: z.number(),
  status: z.enum(['shortlisted_eligible', 'disqualified']),
  disqualifyReason: z.string().optional(),
  insights: z.array(z.string()).default([]),
  acvEstimateUsd: z.number().optional(),
});

export const triageDraftSchema = z.object({
  ranked: z.array(scoredIdeaSchema).default([]),
  shortlistedIdeaIds: z.array(z.string()).default([]),
});

export const triageLockedSchema = z.object({
  ranked: z.array(scoredIdeaSchema),
  shortlistedIdeaIds: z
    .array(z.string())
    .min(SHORTLIST_MIN)
    .max(SHORTLIST_MAX),
  totalEvaluated: z.number().int(),
  disqualifiedCount: z.number().int(),
});

export type TriageVectorScores = z.infer<typeof triageVectorScoresSchema>;
export type ScoredIdea = z.infer<typeof scoredIdeaSchema>;
export type TriageDraft = z.infer<typeof triageDraftSchema>;
export type TriageLocked = z.infer<typeof triageLockedSchema>;

export function emptyTriageDraft(): TriageDraft {
  return { ranked: [], shortlistedIdeaIds: [] };
}

export const TRIAGE_ARTIFACT_KEY = IDEATION_ARTIFACT_KEYS.triage;
