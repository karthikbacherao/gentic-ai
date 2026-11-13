import { z } from 'zod';
import { EXPERIMENT_IDS, PLAYBOOK_ARTIFACT_KEY } from './keys';

export { PLAYBOOK_ARTIFACT_KEY };

export const funnelTargetsSchema = z.object({
  openRateMinPercent: z.number(),
  replyRateMinPercent: z.number(),
  bookingRateMinPercent: z.number(),
  targetCalls: z.number().int().positive(),
});

/** Step 1 — Outreach Plan & Methodology per ICP segment */
export const outreachPlanFieldsSchema = z.object({
  outreachMethodChannels: z.string().min(1),
  conversionTargetMeasurement: z.string().min(1),
  customizedMessaging: z.string().min(1),
  channels: z.array(z.string()).min(1),
  outreachAngle: z.string().min(1),
  cadenceDays: z.array(z.number().int().positive()).min(1),
  plannedLeadVolume: z.number().int().nonnegative(),
  funnelTargets: funnelTargetsSchema,
  outreachScripts: z.array(
    z.object({
      touch: z.number().int().positive(),
      channel: z.string(),
      subject: z.string().optional(),
      body: z.string(),
    }),
  ),
});

/** Step 2 — Mom Test questions + success measurement + evidence checklist */
export const momTestPlanFieldsSchema = z.object({
  momTestQuestions: z.array(z.string()).min(3),
  successfulInterviewMeasurement: z.string().min(1),
  evidenceChecklist: z.array(z.string()).min(1),
});

export const discoveryExperimentSchema = z
  .object({
    experimentId: z.enum(EXPERIMENT_IDS),
    segmentId: z.string().min(1),
    segmentName: z.string().min(1).optional(),
  })
  .merge(outreachPlanFieldsSchema)
  .merge(momTestPlanFieldsSchema.partial());

export const stage42PlaybookArtifactSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('4.2.0'),
  icpRef: z.string(),
  totalPlannedOutreachLeads: z.number().int().nonnegative(),
  totalTargetInterviews: z.number().int().positive(),
  experiments: z.array(discoveryExperimentSchema).length(5),
  antiBiasRules: z.array(z.string()).default([
    'NO_SOLUTION_PITCHING',
    'PAST_BEHAVIOR_ANCHOR_ONLY',
    'FOUNDER_TALK_RATIO_MAX_35_PERCENT',
    'MANDATORY_ARTIFACT_REQUEST',
  ]),
  executiveMemoMarkdown: z.string().optional(),
});

export const playbookDraftSchema = z.object({
  /** outreach → mom_test → lock */
  step: z.enum(['outreach', 'mom_test']).default('outreach'),
  experiments: z.array(discoveryExperimentSchema).default([]),
  totalPlannedOutreachLeads: z.number().int().nonnegative().default(0),
  totalTargetInterviews: z.number().int().nonnegative().default(0),
});

export type DiscoveryExperiment = z.infer<typeof discoveryExperimentSchema>;
export type Stage42PlaybookArtifact = z.infer<typeof stage42PlaybookArtifactSchema>;
export type PlaybookDraft = z.infer<typeof playbookDraftSchema>;

export function emptyPlaybookDraft(): PlaybookDraft {
  return {
    step: 'outreach',
    experiments: [],
    totalPlannedOutreachLeads: 0,
    totalTargetInterviews: 0,
  };
}

export function playbookMomTestComplete(draft: PlaybookDraft): boolean {
  if (draft.experiments.length !== 5) return false;
  return draft.experiments.every(
    (exp) =>
      (exp.momTestQuestions?.length ?? 0) >= 3 &&
      Boolean(exp.successfulInterviewMeasurement?.trim()) &&
      (exp.evidenceChecklist?.length ?? 0) >= 1,
  );
}
