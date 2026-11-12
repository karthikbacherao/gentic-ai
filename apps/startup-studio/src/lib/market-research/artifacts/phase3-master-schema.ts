import { z } from 'zod';
import { marketResearchArchetypeSchema } from './scope-schema';
import {
  analystPredictionSchema,
  competitorRowSchema,
  dataConfidenceSchema,
  macroSizeModuleSchema,
  porterForceSchema,
} from './dossier-schema';
import { citationSchema } from './citation-schema';
import { PHASE3_MASTER_ARTIFACT_KEY } from './keys';

export const moneyScenarioSchema = z.object({
  conservativeUsd: z.number().nonnegative(),
  baseUsd: z.number().nonnegative(),
  optimisticUsd: z.number().nonnegative(),
});

export const sizingMethodSchema = z.object({
  methodology: z.enum(['bottom_up', 'top_down', 'value_theory']),
  scopeDefinition: z.string(),
  tam: moneyScenarioSchema,
  sam: moneyScenarioSchema,
  somY1Y3: moneyScenarioSchema,
  inputs: z.object({
    globalAccounts: z.number().optional(),
    reachableAccounts: z.number().optional(),
    targetAcvUsd: z.number().optional(),
    captureRatePct: z.number().optional(),
    statusQuoSavingsUsd: z.number().optional(),
    valueCaptureSharePct: z.number().optional(),
  }),
  citations: z.array(citationSchema).default([]),
});

export const divergenceSchema = z.object({
  triggered: z.boolean(),
  ratio: z.number().positive(),
  threshold: z.literal(3),
  topDownTamBaseUsd: z.number().nonnegative(),
  bottomUpTamBaseUsd: z.number().nonnegative(),
  rootCause: z
    .enum([
      'category_definition_mismatch',
      'geography_scope_mismatch',
      'buyer_tier_mismatch',
      'stale_or_paywalled_top_down',
      'other',
    ])
    .optional(),
  rootCauseNotes: z.string().optional(),
  primaryStageGateMethod: z.enum(['bottom_up', 'blended']),
});

export const stageGateVerdictSchema = z.object({
  recommendation: z.enum(['go', 'no_go', 'pivot']),
  label: z.string(),
  archetypeApplied: marketResearchArchetypeSchema,
  primaryMethod: z.enum(['bottom_up', 'top_down', 'value_theory', 'blended']),
  reasons: z.array(z.string()).min(1),
});

export const decisionMatrixRowSchema = z.object({
  decision: z.enum([
    'mvp_feature_scope',
    'pricing_packaging',
    'primary_gtm',
    'roadmap_moat',
  ]),
  insight: z.string(),
  mandatoryAction: z.string(),
});

export const phase4HandoffSchema = z.object({
  recommendedSmokeTestPriceUsd: z.number().positive().optional(),
  recommendedGtmChannel: z.string().optional(),
  pricingHypothesisNotes: z.string().optional(),
  jtbdPainThemes: z.array(z.string()).default([]),
  suggestedPhase4Work: z.array(
    z.enum(['mom_test_interviews', 'van_westendorp_wtp', 'concept_test', 'smoke_landing']),
  ),
  pretotypingGuardrails: z.array(z.string()).default([]),
});

export const phase3MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  scopeRef: z.string(),
  dossierRef: z.string(),
  primaryLogRef: z.string(),
  executiveVerdict: z.object({
    stageGate: stageGateVerdictSchema,
    overallConfidencePct: z.number().min(0).max(100),
    confidenceBand: z.enum(['low', 'medium', 'high']),
    confidenceBreakdown: z.array(dataConfidenceSchema),
    thesisBullets: z.array(z.string()).min(1).max(5),
  }),
  macroForecast: z.object({
    trajectory: macroSizeModuleSchema,
    strategicTailwinds: z.array(analystPredictionSchema).default([]),
  }),
  triangulation: z.array(sizingMethodSchema).min(1),
  divergence: divergenceSchema,
  displayTable: z.object({
    tam: moneyScenarioSchema.extend({
      scopeDefinition: z.string(),
      citations: z.array(citationSchema),
    }),
    sam: moneyScenarioSchema.extend({
      scopeDefinition: z.string(),
      citations: z.array(citationSchema),
    }),
    som: moneyScenarioSchema.extend({
      scopeDefinition: z.string(),
      citations: z.array(citationSchema),
    }),
  }),
  qualitative: z.object({
    portersFiveForces: z.array(porterForceSchema).optional(),
    competitiveLandscape: z.array(competitorRowSchema).default([]),
    wedgeSummary: z.string().optional(),
  }),
  decisionMatrix: z.array(decisionMatrixRowSchema).min(4),
  phase4Handoff: phase4HandoffSchema,
  phase4Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('validation'),
    interviewTargetCount: z.number().int().positive(),
    unlockedWorkspaceTools: z.array(z.string()).default([]),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});

export type Phase3Master = z.infer<typeof phase3MasterSchema>;
export type Divergence = z.infer<typeof divergenceSchema>;
export type SizingMethod = z.infer<typeof sizingMethodSchema>;
export type MoneyScenario = z.infer<typeof moneyScenarioSchema>;

export { PHASE3_MASTER_ARTIFACT_KEY };
