import { z } from 'zod';
import { RAT_ARTIFACT_KEY } from './keys';

export { RAT_ARTIFACT_KEY };

export const canvasBlockKeySchema = z.enum([
  'problem',
  'customerSegments',
  'uniqueValueProposition',
  'solution',
  'channels',
  'revenueStreams',
  'costStructure',
  'keyMetrics',
  'unfairAdvantage',
]);

export const phase6InstrumentSchema = z.enum([
  'smoke_landing',
  'fake_door',
  'concierge',
  'pricing_cta',
  'waitlist',
]);

export const ratAssumptionSchema = z.object({
  id: z.string(),
  statement: z.string().min(1),
  sourceBlock: canvasBlockKeySchema,
  impactIfWrong: z.number().min(1).max(5),
  evidenceStrength: z.number().min(1).max(5),
  riskScore: z.number(),
  falsifiableHypothesis: z.string().default(''),
  passFailCriterion: z.string().default(''),
  suggestedPhase6Instrument: phase6InstrumentSchema.default('smoke_landing'),
});

export const ratDraftSchema = z.object({
  assumptions: z.array(ratAssumptionSchema).default([]),
  top3AssumptionIds: z.array(z.string()).default([]),
  backlogAssumptionIds: z.array(z.string()).default([]),
});

export const stage52RatSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  canvasRef: z.string(),
  assumptions: z.array(ratAssumptionSchema).min(3),
  top3AssumptionIds: z.array(z.string()).length(3),
  backlogAssumptionIds: z.array(z.string()).default([]),
  executiveMemoMarkdown: z.string().optional(),
});

export type RatAssumption = z.infer<typeof ratAssumptionSchema>;
export type RatDraft = z.infer<typeof ratDraftSchema>;
export type Stage52Rat = z.infer<typeof stage52RatSchema>;

export function emptyRatDraft(): RatDraft {
  return {
    assumptions: [],
    top3AssumptionIds: [],
    backlogAssumptionIds: [],
  };
}

export function computeRiskScore(impactIfWrong: number, evidenceStrength: number): number {
  return impactIfWrong * (6 - evidenceStrength);
}
