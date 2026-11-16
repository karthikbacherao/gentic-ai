import { z } from 'zod';

export const paintedDoorProcessStepSchema = z.enum([
  'copy',
  'build_publish',
  'measure',
]);

export const landingCopyPageSchema = z.object({
  expId: z.string().min(1),
  icpId: z.string().min(1),
  hypId: z.string().min(1),
  path: z.string().min(1),
  utmCampaign: z.string().min(1),
  hero: z.string().min(1),
  subhead: z.string().min(1),
  proofBullets: z.array(z.string().min(1)).min(1),
  ctaLabel: z.string().min(1),
  waitlistFraming: z.string().min(1),
  surveyQuestions: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  faqAeo: z
    .array(z.object({ q: z.string().min(1), a: z.string().min(1) }))
    .min(1),
  seo: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    ogImageHint: z.string().optional(),
  }),
  approved: z.boolean().default(false),
});

export const qualitativeFollowUpSchema = z.object({
  id: z.string().min(1),
  expId: z.string().min(1),
  contactEmail: z.string().email().or(z.string().min(1)),
  contactedAt: z.string().min(1),
  notes: z.string().min(1),
});

export const stage63CopyDraftSchema = z.object({
  processStep: paintedDoorProcessStepSchema.default('copy'),
  pages: z.array(landingCopyPageSchema).default([]),
  qualitativeFollowUps: z.array(qualitativeFollowUpSchema).default([]),
  sampleGateBypass: z.boolean().default(false),
  executiveMemoMarkdown: z.string().optional(),
});

export const deployArmSchema = z.object({
  expId: z.string().min(1),
  icpId: z.string().min(1),
  path: z.string().min(1),
  utmCampaign: z.string().min(1),
});

export const stage63DeployDraftSchema = z.object({
  studioExperimentLandingId: z.string().optional(),
  appUrl: z.string().optional(),
  vercelProjectId: z.string().optional(),
  isolation: z.literal('path_utm').default('path_utm'),
  arms: z.array(deployArmSchema).default([]),
  agentId: z.string().optional(),
  runId: z.string().optional(),
  status: z
    .enum(['queued', 'building', 'publishing', 'ready', 'error'])
    .default('queued'),
  eventIngestUrl: z.string().optional(),
  ingestTokenId: z.string().optional(),
  /** SHA-256 hex of ingest token; plaintext never re-stored after mint. */
  ingestTokenHash: z.string().optional(),
  errorMessage: z.string().optional(),
});

export const funnelArmVerdictSchema = z.enum([
  'pass',
  'iterate',
  'fail',
  'pending',
]);

export const phase6MasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  copyRef: z.literal('stage_6_3_landing_copy'),
  deployRef: z.literal('stage_6_3_landing_deploy'),
  funnelSummary: z.array(
    z.object({
      expId: z.string(),
      visitors: z.number(),
      signupRate: z.number(),
      crHigh: z.number(),
      sampleMet: z.boolean(),
      sampleGateBypass: z.boolean().optional(),
      verdict: z.enum(['pass', 'iterate', 'fail']),
    }),
  ),
  qualitativeFollowUps: z.object({
    count: z.number().int().min(0),
    minRequired: z.literal(3),
  }),
  phase7Gateway: z.object({
    status: z.literal('UNLOCKED'),
    nextPhase: z.literal('mvp'),
  }),
  lockIdeTabRemainsActive: z.literal(true),
  lockedAt: z.string(),
});

export const pretotypingEventSchema = z.object({
  event: z.enum([
    'page_view',
    'cta_click',
    'email_submit',
    'survey_start',
    'survey_complete',
  ]),
  expId: z.string().min(1),
  icpId: z.string().min(1),
  hypId: z.string().min(1),
  anonId: z.string().min(1),
  path: z.string().optional(),
  utm: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
    })
    .optional(),
  ctaLabel: z.string().optional(),
  email: z.string().email().optional(),
  surveyAnswers: z.array(z.string()).optional(),
});

export type LandingCopyPage = z.infer<typeof landingCopyPageSchema>;
export type Stage63CopyDraft = z.infer<typeof stage63CopyDraftSchema>;
export type Stage63DeployDraft = z.infer<typeof stage63DeployDraftSchema>;
export type Phase6Master = z.infer<typeof phase6MasterSchema>;
export type PretotypingEvent = z.infer<typeof pretotypingEventSchema>;
export type QualitativeFollowUp = z.infer<typeof qualitativeFollowUpSchema>;
export type PaintedDoorProcessStep = z.infer<typeof paintedDoorProcessStepSchema>;

export function emptyStage63CopyDraft(): Stage63CopyDraft {
  return {
    processStep: 'copy',
    pages: [],
    qualitativeFollowUps: [],
    sampleGateBypass: false,
  };
}

export function emptyStage63DeployDraft(): Stage63DeployDraft {
  return {
    isolation: 'path_utm',
    arms: [],
    status: 'queued',
  };
}

export function validateStage63CopyForApprove(draft: Stage63CopyDraft): string | null {
  if (!draft.pages.length) return 'Generate landing copy for every experiment first';
  for (const page of draft.pages) {
    if (!page.hero.trim() || !page.subhead.trim() || !page.ctaLabel.trim()) {
      return `Copy incomplete for ${page.expId}`;
    }
    if (!page.proofBullets.length) return `Proof bullets required for ${page.expId}`;
    if (!page.faqAeo.length) return `AEO FAQ required for ${page.expId}`;
    if (!page.waitlistFraming.toLowerCase().includes('waitlist') &&
        !page.waitlistFraming.toLowerCase().includes('concierge')) {
      return `${page.expId} must keep Beta Waitlist / Concierge framing`;
    }
  }
  return null;
}

export function allCopyApproved(draft: Stage63CopyDraft): boolean {
  return draft.pages.length > 0 && draft.pages.every((p) => p.approved);
}

export function validatePhase6Lock(input: {
  copy: Stage63CopyDraft;
  deploy: Stage63DeployDraft;
  funnelArms: Array<{
    expId: string;
    visitors: number;
    playbookN: number;
    signupRate: number;
    crHigh: number;
    verdict: 'pass' | 'iterate' | 'fail' | 'pending';
  }>;
}): string | null {
  if (!allCopyApproved(input.copy)) return 'Approve copy for every EXP arm first';
  if (input.deploy.status !== 'ready' || !input.deploy.appUrl) {
    return 'Publish at least one ready landing before locking Phase 6';
  }
  if (input.copy.qualitativeFollowUps.length < 3 && !input.copy.sampleGateBypass) {
    return 'Log at least 3 qualitative follow-ups (or enable test bypass)';
  }
  for (const arm of input.funnelArms) {
    const sampleMet = arm.visitors >= arm.playbookN;
    if (!sampleMet && !input.copy.sampleGateBypass) {
      return `Sample N not met for ${arm.expId} (${arm.visitors}/${arm.playbookN}). Enable test bypass for demos.`;
    }
    if (arm.verdict === 'pending' && !input.copy.sampleGateBypass) {
      return `Resolve Pass/Iterate/Fail for ${arm.expId}`;
    }
  }
  if (
    !input.copy.sampleGateBypass &&
    !input.funnelArms.some((a) => a.verdict === 'pass' || a.verdict === 'iterate' || a.verdict === 'fail')
  ) {
    return 'At least one arm needs a Pass/Iterate/Fail verdict';
  }
  if (
    input.copy.sampleGateBypass &&
    input.funnelArms.length > 0 &&
    !input.funnelArms.some((a) => a.verdict === 'pass' || a.verdict === 'iterate' || a.verdict === 'fail')
  ) {
    // Demo bypass still prefers at least one scored arm when traffic exists on any arm
    const anyTraffic = input.funnelArms.some((a) => a.visitors > 0);
    if (anyTraffic) {
      return 'At least one arm needs a Pass/Iterate/Fail verdict';
    }
  }
  return null;
}

export function computeVerdict(input: {
  signupRate: number;
  crHigh: number;
  passSignup?: number;
  passCrHigh?: number;
  failBelow?: number;
}): 'pass' | 'iterate' | 'fail' | 'pending' {
  const passSignup = input.passSignup ?? 0.12;
  const passCrHigh = input.passCrHigh ?? 0.07;
  const failBelow = input.failBelow ?? 0.06;
  if (input.signupRate <= 0 && input.crHigh <= 0) return 'pending';
  if (input.signupRate >= passSignup && input.crHigh >= passCrHigh) return 'pass';
  if (input.signupRate < failBelow) return 'fail';
  return 'iterate';
}
