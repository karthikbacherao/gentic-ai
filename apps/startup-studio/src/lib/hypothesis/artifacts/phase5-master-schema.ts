import { z } from 'zod';
import { businessPathwayIdSchema, hypothesisPathwayIdSchema } from './pathways';
import { xyzHypothesisSchema } from './formulation-schema';
import { ratAssumptionSchema } from './rat-schema';
import { PHASE5_MASTER_ARTIFACT_KEY } from './keys';

export { PHASE5_MASTER_ARTIFACT_KEY };

export const exitGateCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  required: z.string(),
  actual: z.string(),
  passed: z.boolean(),
});

export const phase5MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  selectedPathways: z.object({
    hypothesisPathwayId: hypothesisPathwayIdSchema,
    businessPathwayId: businessPathwayIdSchema,
  }),
  formulationRef: z.string(),
  canvasRef: z.string(),
  assumptions: z.array(ratAssumptionSchema).min(3),
  top3AssumptionIds: z.array(z.string()).length(3),
  backlogAssumptionIds: z.array(z.string()).default([]),
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(exitGateCriterionSchema).min(5),
  }),
  phase6Handoff: z.object({
    unlockedPhase: z.literal('PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR'),
    lockIdeTabRemainsActive: z.literal(true),
    xyz: xyzHypothesisSchema.optional(),
    primaryVariantId: z.string().optional(),
    top3RatIds: z.array(z.string()).length(3),
    designPartnerPoolSize: z.number().int().nonnegative(),
  }),
  phase6Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('pretotyping'),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});

export type ExitGateCriterion = z.infer<typeof exitGateCriterionSchema>;
export type Phase5Master = z.infer<typeof phase5MasterSchema>;
