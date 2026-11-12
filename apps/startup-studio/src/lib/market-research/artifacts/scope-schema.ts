import { z } from 'zod';
import { primaryMarketRegionSchema } from '@/lib/market/primary-market-region';
import { SCOPE_ARTIFACT_KEY } from './keys';

export const marketResearchArchetypeSchema = z.enum([
  'venture_scale',
  'bootstrapped',
  'side_hustle',
]);

export const researchModuleSchema = z.enum([
  'macro_size_growth',
  'account_demographics',
  'budget_pricing',
  'analyst_predictions',
  'porters_five_forces',
  'competitive_audit',
]);

export const researchQuerySchema = z.object({
  id: z.string(),
  track: z.enum(['quantitative', 'qualitative']),
  module: researchModuleSchema,
  queryText: z.string().min(1),
  preferredSources: z.array(z.string()).default([]),
  tierPriority: z.array(z.enum(['t4', 't3', 't2', 't1'])).min(1),
});

export const researchScopeDraftSchema = z.object({
  primaryHypothesisId: z.string().optional(),
  siblingHypothesisIds: z.array(z.string()).default([]),
  ventureArchetype: marketResearchArchetypeSchema.optional(),
  minTamThresholdUsd: z.number().nonnegative().optional(),
  targetAcvFloorUsd: z.number().positive().optional(),
  primaryMarketRegion: primaryMarketRegionSchema.optional(),
  geography: z
    .object({
      include: z.array(z.string()).default([]),
      exclude: z.array(z.string()).default([]),
    })
    .optional(),
  geoSourcePackId: z.string().optional(),
  buyerPersona: z
    .object({
      title: z.string().optional(),
      department: z.string().optional(),
      firmographics: z.string().optional(),
    })
    .optional(),
  runwayMonths: z.number().positive().optional(),
  validationBudgetUsd: z.number().nonnegative().optional(),
  impliedCacCeilingUsd: z.number().positive().optional(),
  statusQuoWorkarounds: z.array(z.string()).default([]),
  painSeverityNotes: z.string().optional(),
  fmfGaps: z.array(z.string()).default([]),
  queuedQueries: z.array(researchQuerySchema).default([]),
  hypothesisOptions: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        targetIcp: z.string().optional(),
        estimatedAcvUsd: z.number().optional(),
      }),
    )
    .default([]),
  confirmed: z.boolean().optional(),
});

export const researchScopeLockedSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  ingestedPhase1Ref: z.string(),
  ingestedPhase2Ref: z.string(),
  primaryHypothesisId: z.string().min(1),
  siblingHypothesisIds: z.array(z.string()).default([]),
  ventureArchetype: marketResearchArchetypeSchema,
  minTamThresholdUsd: z.number().nonnegative(),
  targetAcvFloorUsd: z.number().positive(),
  primaryMarketRegion: primaryMarketRegionSchema,
  geography: z.object({
    include: z.array(z.string()).min(1),
    exclude: z.array(z.string()).default([]),
  }),
  geoSourcePackId: z.string().min(1),
  buyerPersona: z.object({
    title: z.string().min(1),
    department: z.string().optional(),
    firmographics: z.string().optional(),
  }),
  runwayMonths: z.number().positive(),
  validationBudgetUsd: z.number().nonnegative(),
  impliedCacCeilingUsd: z.number().positive().optional(),
  statusQuoWorkarounds: z.array(z.string()).default([]),
  painSeverityNotes: z.string().optional(),
  fmfGaps: z.array(z.string()).default([]),
  queuedQueries: z.array(researchQuerySchema).min(1),
  researchScopeUnlocked: z.literal(true),
  founderConfirmedAt: z.string().datetime(),
  executiveMemoMarkdown: z.string().optional(),
});

export type ResearchScopeDraft = z.infer<typeof researchScopeDraftSchema>;
export type ResearchScopeLocked = z.infer<typeof researchScopeLockedSchema>;
export type ResearchQuery = z.infer<typeof researchQuerySchema>;

export function emptyResearchScopeDraft(): ResearchScopeDraft {
  return researchScopeDraftSchema.parse({});
}

export { SCOPE_ARTIFACT_KEY };
