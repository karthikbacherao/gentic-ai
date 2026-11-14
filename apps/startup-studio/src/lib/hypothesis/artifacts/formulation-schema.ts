import { z } from 'zod';
import {
  DEFAULT_HYPOTHESIS_PATHWAY,
  hypothesisPathwayIdSchema,
} from './pathways';
import { FORMULATION_ARTIFACT_KEY } from './keys';

export { FORMULATION_ARTIFACT_KEY };

export const painFeatureRowSchema = z.object({
  frictionId: z.string().min(1),
  frictionLabel: z.string().min(1),
  kind: z.enum(['friction', 'anxiety']).default('friction'),
  quantifiedStatusQuo: z.string().min(1),
  mvpReliever: z.string().min(1),
  featureId: z.string().min(1),
  v2Exclusion: z.string().default(''),
});

export const xyzHypothesisSchema = z.object({
  id: z.string().default('HYP-MASTER-05'),
  targetIcp: z.string().min(1),
  triggerEvent: z.string().min(1),
  statusQuoProblem: z.string().min(1),
  solutionMechanism: z.string().min(1),
  pricingAnchor: z.string().min(1),
  xyzPrediction: z.object({
    visitorConversionPercent: z.number().positive(),
    qualifiedLeadDepositPercent: z.number().positive(),
    minPaidDepositsOrLois: z.number().int().positive(),
    depositAmountUsd: z.number().positive(),
    narrativeMarkdown: z.string().optional(),
  }),
});

export const landingVariantSchema = z.object({
  id: z.string().min(1),
  personaLabel: z.string().min(1),
  sourceIcpIds: z.array(z.string()).default([]),
  heroHook: z.string().min(1),
  primaryCta: z.string().min(1),
  conversionGate: z.string().min(1),
  isPrimary: z.boolean().default(false),
});

/** Pathway A1 — Strategyzer VPC + Savoia XYZ */
export const a1FormSchema = z.object({
  masterHypothesis: xyzHypothesisSchema,
  variants: z.array(landingVariantSchema).min(1),
});

/** Pathway A2 — YC hair-on-fire / 10× wedge */
export const a2FormSchema = z.object({
  bottleneck: z.string().min(1),
  statusQuoBaseline: z.string().min(1),
  tenXTarget: z.string().min(1),
  ahaMoment: z.string().min(1),
  speedOrCostMultiple: z.number().min(10).default(10),
  wedgeFeatureId: z.string().min(1),
});

/** Pathway A3 — HBS JTBD switching forces */
export const a3FormSchema = z.object({
  push: z.string().min(1),
  pull: z.string().min(1),
  anxiety: z.string().min(1),
  habit: z.string().min(1),
  switchingNarrative: z.string().min(1),
  primaryRelieverFeatureId: z.string().min(1),
});

export const formulationDraftSchema = z.object({
  hypothesisPathwayId: hypothesisPathwayIdSchema.default(DEFAULT_HYPOTHESIS_PATHWAY),
  pathwayOverrideReason: z.string().optional(),
  painFeatureMatrix: z.array(painFeatureRowSchema).default([]),
  phase4GuardrailsAcknowledged: z.array(z.string()).default([]),
  a1: a1FormSchema.optional(),
  a2: a2FormSchema.optional(),
  a3: a3FormSchema.optional(),
});

export const stage51FormulationSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  hypothesisPathwayId: hypothesisPathwayIdSchema,
  pathwayOverrideReason: z.string().optional(),
  painFeatureMatrix: z.array(painFeatureRowSchema).min(1).max(5),
  phase4GuardrailsAcknowledged: z.array(z.string()).default([]),
  a1: a1FormSchema.optional(),
  a2: a2FormSchema.optional(),
  a3: a3FormSchema.optional(),
  executiveMemoMarkdown: z.string().optional(),
});

export type PainFeatureRow = z.infer<typeof painFeatureRowSchema>;
export type XyzHypothesis = z.infer<typeof xyzHypothesisSchema>;
export type LandingVariant = z.infer<typeof landingVariantSchema>;
export type A1Form = z.infer<typeof a1FormSchema>;
export type A2Form = z.infer<typeof a2FormSchema>;
export type A3Form = z.infer<typeof a3FormSchema>;
export type FormulationDraft = z.infer<typeof formulationDraftSchema>;
export type Stage51Formulation = z.infer<typeof stage51FormulationSchema>;

export function emptyFormulationDraft(): FormulationDraft {
  return {
    hypothesisPathwayId: DEFAULT_HYPOTHESIS_PATHWAY,
    painFeatureMatrix: [],
    phase4GuardrailsAcknowledged: [],
  };
}

/** Validate pathway-specific body is present and matrix is 1:1. */
export function validateFormulationForLock(draft: FormulationDraft): string | null {
  if (draft.hypothesisPathwayId === 'A4_sequoia_future_back') {
    return 'Pathway A4 is disqualified on the bootstrapped track';
  }
  if (draft.painFeatureMatrix.length < 1 || draft.painFeatureMatrix.length > 5) {
    return 'Pain→feature matrix must have 1–5 VPC rows';
  }
  const featureIds = new Set<string>();
  for (const row of draft.painFeatureMatrix) {
    if (!row.frictionId || !row.mvpReliever || !row.featureId) {
      return 'Each matrix row needs friction/anxiety ID, reliever, and feature ID';
    }
    if (featureIds.has(row.featureId)) {
      return `Duplicate feature ID ${row.featureId} — VPC requires 1:1 rows`;
    }
    featureIds.add(row.featureId);
  }

  if (draft.hypothesisPathwayId === 'A1_strategyzer_xyz') {
    if (!draft.a1?.masterHypothesis || !draft.a1.variants?.length) {
      return 'Pathway A1 requires XYZ master hypothesis and ≥1 landing variant';
    }
    const parsed = a1FormSchema.safeParse(draft.a1);
    if (!parsed.success) return 'Pathway A1 form is incomplete';
  }
  if (draft.hypothesisPathwayId === 'A2_yc_hair_on_fire') {
    const parsed = a2FormSchema.safeParse(draft.a2);
    if (!parsed.success) return 'Pathway A2 hair-on-fire form is incomplete';
    const wedge = draft.a2!.wedgeFeatureId;
    if (!featureIds.has(wedge)) return 'A2 wedge feature must exist in the pain→feature matrix';
  }
  if (draft.hypothesisPathwayId === 'A3_hbs_switching') {
    const parsed = a3FormSchema.safeParse(draft.a3);
    if (!parsed.success) return 'Pathway A3 switching-forces form is incomplete';
    const rel = draft.a3!.primaryRelieverFeatureId;
    if (!featureIds.has(rel)) {
      return 'A3 primary reliever must exist in the pain→feature matrix';
    }
  }
  return null;
}
