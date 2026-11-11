import { z } from 'zod';
import { ideationFrameworkIdSchema } from './framework-schema';
import { IDEATION_ARTIFACT_KEYS } from './keys';

export const hypothesisMatrixDraftSchema = z.object({
  hypothesisId: z.string(),
  ideaId: z.string(),
  title: z.string().min(1),
  targetIcp: z.string().optional(),
  quantifiedPain: z.string().optional(),
  statusQuo: z.string().optional(),
  proposedMechanism: z.string().optional(),
  uvp: z.string().optional(),
  estimatedAcvUsd: z.number().positive().optional(),
  /** Explicit quantitative pass/fail threshold before Validation interviews. */
  falsificationGate: z.string().optional(),
  pricingModelNotes: z.string().optional(),
  tamSanity: z
    .object({
      reachableCustomers: z.number().optional(),
      impliedArr: z.number().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

export const hypothesisMatrixSchema = z.object({
  hypothesisId: z.string(),
  title: z.string().min(1),
  targetIcp: z.string().min(1),
  quantifiedPain: z.string().min(1),
  statusQuo: z.string().min(1),
  proposedMechanism: z.string().min(1),
  uvp: z.string().min(1),
  estimatedAcvUsd: z.number().positive(),
  falsificationGate: z.string().min(1),
  pricingModelNotes: z.string().optional(),
  tamSanity: z
    .object({
      reachableCustomers: z.number().optional(),
      impliedArr: z.number().optional(),
      notes: z.string().optional(),
    })
    .optional(),
  phase3Ready: z.literal(true),
});

export const hypothesesDraftSchema = z.object({
  matrices: z.array(hypothesisMatrixDraftSchema).default([]),
  activeIndex: z.number().int().nonnegative().default(0),
});

export const phase2MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  selectedFramework: ideationFrameworkIdSchema,
  validatedSearchBoundary: z.string(),
  finalProblemHypotheses: z.array(hypothesisMatrixSchema).min(1),
  phase3Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.string(),
    interviewTargetCount: z.number().int().positive(),
    unlockedWorkspaceTools: z.array(z.string()),
  }),
});

export type HypothesisMatrixDraft = z.infer<typeof hypothesisMatrixDraftSchema>;
export type HypothesisMatrix = z.infer<typeof hypothesisMatrixSchema>;
export type HypothesesDraft = z.infer<typeof hypothesesDraftSchema>;
export type Phase2Master = z.infer<typeof phase2MasterSchema>;

export function emptyHypothesesDraft(): HypothesesDraft {
  return { matrices: [], activeIndex: 0 };
}

export const PHASE2_MASTER_ARTIFACT_KEY = IDEATION_ARTIFACT_KEYS.phase2Master;
