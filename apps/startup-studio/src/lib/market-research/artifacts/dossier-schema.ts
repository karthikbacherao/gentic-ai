import { z } from 'zod';
import { citationSchema } from './citation-schema';
import { DOSSIER_ARTIFACT_KEY } from './keys';

export const dataConfidenceSchema = z.object({
  variableKey: z.string(),
  scorePct: z.number().min(0).max(100),
  status: z.enum(['ok', 'INSUFFICIENT_PUBLIC_DATA', 'low_confidence']),
  factors: z.object({
    sourceTierWeight: z.number().min(0).max(1),
    recencyFactor: z.number().min(0).max(1),
    icpMatchPrecision: z.number().min(0).max(1),
  }),
  notes: z.string().optional(),
});

export const macroSizeModuleSchema = z.object({
  baselineYear: z.number().int(),
  baselineValueUsd: z.number().optional(),
  forecastYear: z.number().int(),
  forecastValueUsd: z.number().optional(),
  cagrPct: z.number().optional(),
  regionalSplit: z
    .array(
      z.object({
        region: z.string(),
        sharePct: z.number(),
        valueUsd: z.number().optional(),
      }),
    )
    .default([]),
  citations: z.array(citationSchema).default([]),
});

export const accountDemographicsModuleSchema = z.object({
  totalAccounts: z.number().int().nonnegative().optional(),
  byCompanySize: z
    .array(z.object({ tier: z.string(), count: z.number().int().nonnegative() }))
    .default([]),
  citations: z.array(citationSchema).default([]),
});

export const budgetPricingModuleSchema = z.object({
  incumbentAcvUsd: z.number().optional(),
  spendPerEmployeeUsd: z.number().optional(),
  statusQuoAnnualCostUsd: z.number().optional(),
  citations: z.array(citationSchema).default([]),
});

export const analystPredictionSchema = z.object({
  statement: z.string(),
  horizonYear: z.number().int().optional(),
  citations: z.array(citationSchema).default([]),
});

export const porterForceSchema = z.object({
  force: z.enum([
    'competitive_rivalry',
    'buyer_power',
    'supplier_power',
    'threat_of_substitutes',
    'threat_of_new_entrants',
  ]),
  score1to5: z.number().min(1).max(5),
  evidence: z.string(),
  citations: z.array(citationSchema).default([]),
});

export const competitorRowSchema = z.object({
  name: z.string(),
  type: z.enum(['direct', 'indirect', 'workaround']),
  pricingNotes: z.string().optional(),
  coreStrength: z.string().optional(),
  customerFriction: z.string().optional(),
  citations: z.array(citationSchema).default([]),
});

export const dossierDraftSchema = z.object({
  researchJobIds: z.array(z.string()).default([]),
  quantitative: z
    .object({
      macroSize: macroSizeModuleSchema.partial().optional(),
      accountDemographics: accountDemographicsModuleSchema.partial().optional(),
      budgetPricing: budgetPricingModuleSchema.partial().optional(),
    })
    .optional(),
  qualitative: z
    .object({
      analystPredictions: z.array(analystPredictionSchema).default([]),
      portersFiveForces: z.array(porterForceSchema).optional(),
      competitiveLandscape: z.array(competitorRowSchema).default([]),
      jtbdSwitchingNotes: z.string().optional(),
      pestelNotes: z.string().optional(),
    })
    .optional(),
  jtbdPainClusters: z
    .array(
      z.object({
        theme: z.string(),
        evidence: z.string(),
        citations: z.array(citationSchema),
      }),
    )
    .default([]),
  variableConfidence: z.array(dataConfidenceSchema).default([]),
  overallConfidencePct: z.number().min(0).max(100).optional(),
  executiveMemoMarkdown: z.string().optional(),
});

export const dossierLockedSchema = dossierDraftSchema.extend({
  status: z.literal('COMPLETED & LOCKED'),
  scopeRef: z.string(),
  variableConfidence: z.array(dataConfidenceSchema).min(1),
  overallConfidencePct: z.number().min(0).max(100),
});

export type DossierDraft = z.infer<typeof dossierDraftSchema>;
export type DossierLocked = z.infer<typeof dossierLockedSchema>;
export type DataConfidence = z.infer<typeof dataConfidenceSchema>;

export function emptyDossierDraft(): DossierDraft {
  return dossierDraftSchema.parse({});
}

export { DOSSIER_ARTIFACT_KEY };
