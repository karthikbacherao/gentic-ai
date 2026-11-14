import { z } from 'zod';
import { canvasBlockKeySchema } from './lean-canvas-schema';

export const ratCategorySchema = z.enum(['solution', 'pricing']);
export const ratRiskLevelSchema = z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

export const phase6InstrumentSchema = z.enum([
  'smoke_landing',
  'fake_door',
  'concierge',
  'pricing_cta',
  'waitlist',
  'wizard_of_oz',
  'benchmark',
]);

export const ratAssumptionSchema = z.object({
  id: z.string().min(1),
  category: ratCategorySchema,
  statement: z.string().min(1),
  riskLevel: ratRiskLevelSchema.default('HIGH'),
  whyItMatters: z.string().min(1),
  sourceBlock: canvasBlockKeySchema.optional(),
  impactIfWrong: z.number().min(1).max(5),
  evidenceStrength: z.number().min(1).max(5),
  riskScore: z.number(),
  phase6Experiment: z.string().min(1),
  passFailCriterion: z.string().min(1),
  suggestedPhase6Instrument: phase6InstrumentSchema.default('smoke_landing'),
});

export const ratDraftSchema = z.object({
  assumptions: z.array(ratAssumptionSchema).default([]),
  top3AssumptionIds: z.array(z.string()).default([]),
  backlogAssumptionIds: z.array(z.string()).default([]),
});

export type RatCategory = z.infer<typeof ratCategorySchema>;
export type RatRiskLevel = z.infer<typeof ratRiskLevelSchema>;
export type Phase6Instrument = z.infer<typeof phase6InstrumentSchema>;
export type RatAssumption = z.infer<typeof ratAssumptionSchema>;
export type RatDraft = z.infer<typeof ratDraftSchema>;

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

export function rankAssumptions(assumptions: RatAssumption[]): RatAssumption[] {
  const levelBoost: Record<RatRiskLevel, number> = {
    CRITICAL: 100,
    HIGH: 50,
    MEDIUM: 20,
    LOW: 0,
  };
  return [...assumptions].sort((a, b) => {
    const scoreA = a.riskScore + levelBoost[a.riskLevel];
    const scoreB = b.riskScore + levelBoost[b.riskLevel];
    return scoreB - scoreA;
  });
}

export function validateRatTop3(draft: RatDraft): string | null {
  if (draft.assumptions.length < 3) return 'Need at least 3 RAT assumptions';
  if (draft.top3AssumptionIds.length !== 3) return 'Lock exactly Top 3 RATs';
  const ids = new Set(draft.assumptions.map((a) => a.id));
  for (const id of draft.top3AssumptionIds) {
    if (!ids.has(id)) return `Top 3 id ${id} is not in the assumption ledger`;
  }
  for (const a of draft.assumptions) {
    if (!a.phase6Experiment?.trim() || !a.passFailCriterion?.trim()) {
      return `Assumption ${a.id} needs Phase 6 experiment and pass criteria`;
    }
  }
  return null;
}
