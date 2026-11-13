import { z } from 'zod';
import { PHASE5_MASTER_ARTIFACT_KEY } from './keys';

export { PHASE5_MASTER_ARTIFACT_KEY };

export const exitGateCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  required: z.string(),
  actual: z.string(),
  passed: z.boolean(),
});

export const vpcPainSchema = z.object({
  id: z.string(),
  label: z.string(),
  sourceFrictionId: z.string().optional(),
});

export const vpcFeatureSchema = z.object({
  id: z.string(),
  label: z.string(),
  relievesPainIds: z.array(z.string()).min(1),
  createsGainIds: z.array(z.string()).default([]),
});

export const vpcSchema = z.object({
  jobs: z.array(z.string()).default([]),
  pains: z.array(vpcPainSchema).default([]),
  gains: z.array(z.string()).default([]),
  features: z.array(vpcFeatureSchema).default([]),
  painRelievers: z.array(z.string()).default([]),
  gainCreators: z.array(z.string()).default([]),
  guardrailsAcknowledged: z.boolean().default(false),
});

export const vpcDraftSchema = vpcSchema;

export const phase5MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  canvasRef: z.string(),
  ratRef: z.string(),
  vpc: z.object({
    jobs: z.array(z.string()).min(1),
    pains: z.array(vpcPainSchema).min(3),
    gains: z.array(z.string()).default([]),
    features: z.array(vpcFeatureSchema).min(1).max(3),
    painRelievers: z.array(z.string()).default([]),
    gainCreators: z.array(z.string()).default([]),
    guardrailsAcknowledged: z.literal(true),
  }),
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(exitGateCriterionSchema).min(5),
  }),
  phase6Handoff: z.object({
    unlockedPhase: z.literal('PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR'),
    lockIdeTabRemainsActive: z.literal(true),
    top3RatIds: z.array(z.string()).length(3),
    suggestedInstruments: z.array(z.string()).min(1),
    designPartnerPoolSize: z.number().int().nonnegative(),
  }),
  phase6Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('pretotyping'),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});

export type VpcDraft = z.infer<typeof vpcDraftSchema>;
export type Phase5Master = z.infer<typeof phase5MasterSchema>;
export type ExitGateCriterion = z.infer<typeof exitGateCriterionSchema>;

export function emptyVpcDraft(): VpcDraft {
  return {
    jobs: [],
    pains: [],
    gains: [],
    features: [],
    painRelievers: [],
    gainCreators: [],
    guardrailsAcknowledged: false,
  };
}
