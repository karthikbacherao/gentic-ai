import { z } from 'zod';
import { PHASE4_MASTER_ARTIFACT_KEY } from './keys';

export { PHASE4_MASTER_ARTIFACT_KEY };

export const frictionPointSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  switchingTrigger: z.string(),
  jtbdDimensions: z.array(z.enum(['functional', 'emotional', 'social'])).default([]),
});

export const statusQuoAlternativeSchema = z.object({
  name: z.string(),
  adoptionSharePercent: z.number().optional(),
  functionalFailureMode: z.string(),
  emotionalFriction: z.string().optional(),
  socialFriction: z.string().optional(),
});

export const exitGateCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  required: z.string(),
  actual: z.string(),
  passed: z.boolean(),
});

export const phase4MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.1.0'),
  icpRef: z.string(),
  playbookRef: z.string(),
  boardRef: z.string(),
  stageGateVerdict: z.object({
    passed: z.literal(true),
    criteria: z.array(exitGateCriterionSchema).min(6),
    qualityGatedInterviews: z.number().int(),
    outOfNetworkRatioPercent: z.number(),
    unpromptedPainConfirmationPercent: z.number(),
    universalFrictionPointsCount: z.number().int(),
    workflowArtifactsSecured: z.number().int(),
  }),
  validatedIcpBeachheads: z.array(
    z.object({
      segmentId: z.string(),
      name: z.string(),
      painConfirmationPercent: z.number(),
      quantifiedStatusQuoLoss: z.string(),
      pilotOptInCount: z.number().int(),
    }),
  ),
  jtbdStatusQuoSynthesis: z.object({
    primaryAlternatives: z.array(statusQuoAlternativeSchema).min(1),
    universalFrictionPoints: z.array(frictionPointSchema).min(3),
    fourForces: z.object({
      push: z.string(),
      pull: z.string(),
      anxiety: z.string(),
      habit: z.string(),
    }),
    criticalAdoptionAnxiety: z.string().optional(),
  }),
  phase5Handoff: z.object({
    unlockedPhase: z.literal('PHASE_5_PROBLEM_SOLUTION_HYPOTHESIS_AND_LEAN_CANVAS'),
    lockIdeTabRemainsActive: z.literal(true),
    designPartnerWarmPoolSize: z.number().int().nonnegative(),
    mandatorySolutionGuardrails: z.array(z.string()).default([]),
  }),
  phase5Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('hypothesis'),
  }),
  executiveMemoMarkdown: z.string().optional(),
  lockedAt: z.string().datetime(),
});

export const synthesisDraftSchema = z.object({
  primaryAlternatives: z.array(statusQuoAlternativeSchema).default([]),
  universalFrictionPoints: z.array(frictionPointSchema).default([]),
  fourForces: z
    .object({
      push: z.string().default(''),
      pull: z.string().default(''),
      anxiety: z.string().default(''),
      habit: z.string().default(''),
    })
    .default({ push: '', pull: '', anxiety: '', habit: '' }),
  criticalAdoptionAnxiety: z.string().optional(),
  founderConfirmedAnnualLossUsd: z
    .object({
      min: z.number().nonnegative(),
      max: z.number().nonnegative(),
    })
    .optional(),
  artifactWaiver: z.object({ reason: z.string().min(1) }).optional(),
});

export type FrictionPoint = z.infer<typeof frictionPointSchema>;
export type StatusQuoAlternative = z.infer<typeof statusQuoAlternativeSchema>;
export type ExitGateCriterion = z.infer<typeof exitGateCriterionSchema>;
export type Phase4Master = z.infer<typeof phase4MasterSchema>;
export type SynthesisDraft = z.infer<typeof synthesisDraftSchema>;

export function emptySynthesisDraft(): SynthesisDraft {
  return {
    primaryAlternatives: [],
    universalFrictionPoints: [],
    fourForces: { push: '', pull: '', anxiety: '', habit: '' },
    criticalAdoptionAnxiety: undefined,
    founderConfirmedAnnualLossUsd: undefined,
    artifactWaiver: undefined,
  };
}

/**
 * Recover editable JTBD draft from Phase 4 artifact payload
 * (`{ draft, locked }` or a bare locked master).
 */
export function synthesisDraftFromPhase4Payload(payload: unknown): SynthesisDraft {
  if (!payload || typeof payload !== 'object') return emptySynthesisDraft();
  const body = payload as {
    draft?: SynthesisDraft;
    locked?: Phase4Master;
  } & Partial<Phase4Master>;

  if (body.draft && typeof body.draft === 'object') {
    return { ...emptySynthesisDraft(), ...body.draft };
  }

  const locked =
    body.locked && typeof body.locked === 'object'
      ? body.locked
      : 'jtbdStatusQuoSynthesis' in body
        ? (body as Phase4Master)
        : null;

  if (!locked?.jtbdStatusQuoSynthesis) return emptySynthesisDraft();

  const jtbd = locked.jtbdStatusQuoSynthesis;
  return {
    ...emptySynthesisDraft(),
    primaryAlternatives: jtbd.primaryAlternatives || [],
    universalFrictionPoints: jtbd.universalFrictionPoints || [],
    fourForces: jtbd.fourForces || { push: '', pull: '', anxiety: '', habit: '' },
    criticalAdoptionAnxiety: jtbd.criticalAdoptionAnxiety,
  };
}
