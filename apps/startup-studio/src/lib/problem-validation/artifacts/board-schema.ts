import { z } from 'zod';
import { BOARD_ARTIFACT_KEY, EXPERIMENT_IDS } from './keys';

export { BOARD_ARTIFACT_KEY };

export const networkTypeSchema = z.enum(['cold_out_of_network', 'warm']);
export const talkRatioBandSchema = z.enum(['under_35', '35_to_50', 'over_50']);

export const manualQualityChecklistSchema = z.object({
  talkRatioBand: talkRatioBandSchema,
  noPitchAttestation: z.boolean(),
  hasQuantifiedPastAnchor: z.boolean(),
  networkTypeRecorded: z.boolean(),
  founderNotes: z.string().optional(),
});

export const momTestEvidenceFieldsSchema = z.object({
  meetingSummary: z.string().min(1),
  keyInsights: z.string().optional(),
  verifiablePastAction: z.string().min(1),
  hardCostNotes: z.string().optional(),
  hardCostUsd: z.number().optional(),
  hardHours: z.number().optional(),
  workaroundTools: z.string().min(1),
  verbatimQuote: z.string().optional(),
  icpFit: z.enum(['strong', 'weak', 'disqualified', 'invalid']),
  pitchLeakageHints: z.array(z.string()).default([]),
});

export const interviewSourceSchema = z.object({
  pastedText: z.string().optional(),
  uploadIds: z.array(z.string()).default([]),
  extractedPlainText: z.string().optional(),
  sourceKind: z.enum(['paste', 'file', 'paste_and_file']).optional(),
});

export const interviewExtractSchema = z.object({
  status: z.enum(['pending', 'ready', 'failed', 'confirmed']),
  draft: momTestEvidenceFieldsSchema.partial().optional(),
  confirmed: momTestEvidenceFieldsSchema.optional(),
  model: z.string().optional(),
  error: z.string().optional(),
  extractedAt: z.string().datetime().optional(),
  confirmedAt: z.string().datetime().optional(),
});

/** Experiment card + tracking row for Validation Board */
export const funnelMetricsSchema = z.object({
  experimentId: z.enum(EXPERIMENT_IDS),
  name: z.string().optional(),
  whatsBeingDiscovered: z.string().optional(),
  goals: z.string().optional(),
  whatsBeingTested: z.string().optional(),
  /** Total Outreach Volume */
  leadsContacted: z.number().int().nonnegative().default(0),
  messagesSent: z.number().int().nonnegative().default(0),
  opensCount: z.number().int().nonnegative().default(0),
  repliesCount: z.number().int().nonnegative().default(0),
  callsBooked: z.number().int().nonnegative().default(0),
  callsHeld: z.number().int().nonnegative().default(0),
  hardCostsIdentifiedNotes: z.string().optional(),
  visualArtifactsSecured: z.boolean().optional(),
  falsePositivesDisqualified: z.number().int().nonnegative().default(0),
  pilotOptInCount: z.number().int().nonnegative().default(0),
  decision: z
    .enum(['in_progress', 'scale_lock', 'lock', 'hold', 'kill_pivot'])
    .default('in_progress'),
  targetInterviewQuota: z.number().int().nonnegative().optional(),
});

export const interviewRecordSchema = z.object({
  id: z.string(),
  experimentId: z.enum(EXPERIMENT_IDS),
  segmentId: z.string(),
  respondentAlias: z.string(),
  networkType: networkTypeSchema,
  source: interviewSourceSchema,
  extract: interviewExtractSchema,
  evidence: momTestEvidenceFieldsSchema.optional(),
  artifactShared: z.boolean().default(false),
  artifactUploadIds: z.array(z.string()).default([]),
  pilotOptIn: z.boolean().default(false),
  nextStepNotes: z.string().optional(),
  qualityChecklist: manualQualityChecklistSchema.optional(),
  momTestPass: z.boolean(),
  rejectionReason: z.string().optional(),
  conductedAt: z.string().datetime().optional(),
});

export const boardRollupsSchema = z.object({
  callsCompleted: z.number().int().nonnegative(),
  passedMomTestCount: z.number().int().nonnegative(),
  rejectedCount: z.number().int().nonnegative(),
  outOfNetworkPassedCount: z.number().int().nonnegative(),
  outOfNetworkRatioPercent: z.number(),
  strongPainPercentAmongPassed: z.number(),
  artifactsSecuredCount: z.number().int().nonnegative(),
  pilotOptInCount: z.number().int().nonnegative(),
  disqualifiedSegmentIds: z.array(z.string()).default([]),
});

export const stage43ValidationBoardSchema = z.object({
  status: z.enum(['draft', 'COMPLETED & LOCKED']),
  schemaVersion: z.literal('4.2.0'),
  playbookRef: z.string().optional(),
  funnelByExperiment: z.array(funnelMetricsSchema).default([]),
  interviews: z.array(interviewRecordSchema).default([]),
  rollups: boardRollupsSchema.optional(),
  artifactWaiver: z.object({ reason: z.string().min(1) }).optional(),
  founderConfirmedAnnualLossUsd: z
    .object({
      min: z.number().nonnegative(),
      max: z.number().nonnegative(),
    })
    .optional(),
  executiveMemoMarkdown: z.string().optional(),
});

export type ManualQualityChecklist = z.infer<typeof manualQualityChecklistSchema>;
export type MomTestEvidenceFields = z.infer<typeof momTestEvidenceFieldsSchema>;
export type InterviewSource = z.infer<typeof interviewSourceSchema>;
export type InterviewExtract = z.infer<typeof interviewExtractSchema>;
export type FunnelMetrics = z.infer<typeof funnelMetricsSchema>;
export type InterviewRecord = z.infer<typeof interviewRecordSchema>;
export type BoardRollups = z.infer<typeof boardRollupsSchema>;
export type Stage43ValidationBoard = z.infer<typeof stage43ValidationBoardSchema>;
export type BoardDraft = Stage43ValidationBoard;

export function emptyFunnelRow(
  experimentId: (typeof EXPERIMENT_IDS)[number],
  quota = 0,
  meta?: Partial<
    Pick<
      FunnelMetrics,
      'name' | 'whatsBeingDiscovered' | 'goals' | 'whatsBeingTested'
    >
  >,
): FunnelMetrics {
  return {
    experimentId,
    name: meta?.name,
    whatsBeingDiscovered: meta?.whatsBeingDiscovered,
    goals: meta?.goals,
    whatsBeingTested: meta?.whatsBeingTested,
    leadsContacted: 0,
    messagesSent: 0,
    opensCount: 0,
    repliesCount: 0,
    callsBooked: 0,
    callsHeld: 0,
    hardCostsIdentifiedNotes: '',
    visualArtifactsSecured: false,
    falsePositivesDisqualified: 0,
    pilotOptInCount: 0,
    decision: 'in_progress',
    targetInterviewQuota: quota,
  };
}

export function emptyBoardDraft(): BoardDraft {
  return {
    status: 'draft',
    schemaVersion: '4.2.0',
    playbookRef: undefined,
    funnelByExperiment: [],
    interviews: [],
    rollups: undefined,
    artifactWaiver: undefined,
    founderConfirmedAnnualLossUsd: undefined,
  };
}

/** Derived tracking rates for display (not stored). */
export function deriveFunnelRates(row: FunnelMetrics) {
  const msgs = Math.max(row.messagesSent, 1);
  const booked = Math.max(row.callsBooked, 1);
  return {
    openRatePercent: Math.round((row.opensCount / msgs) * 1000) / 10,
    replyRatePercent: Math.round((row.repliesCount / msgs) * 1000) / 10,
    showRatePercent: Math.round((row.callsHeld / booked) * 1000) / 10,
  };
}
