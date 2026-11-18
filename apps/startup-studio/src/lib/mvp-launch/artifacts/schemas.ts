import { z } from 'zod';

export const homepageSectionKindSchema = z.enum([
  'hero',
  'problem',
  'solution',
  'features',
  'proof',
  'audience',
  'onboarding',
  'faq',
  'final_cta',
]);

export const homepageSectionSchema = z.object({
  id: z.string().min(1),
  kind: homepageSectionKindSchema,
  headline: z.string().default(''),
  body: z.string().default(''),
  ctaLabel: z.string().optional(),
  ctaHrefHint: z.string().optional(),
  bullets: z.array(z.string()).optional(),
});

export const homepageCopyDraftSchema = z.object({
  processStep: z.enum(['edit', 'approve', 'locked']).default('edit'),
  releaseName: z.string().default('MVP v1.0'),
  sectionCountTarget: z.union([
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
  ]).default(6),
  sections: z.array(homepageSectionSchema).default([]),
  sourceArtifactKeys: z.array(z.string()).default([]),
  approvedAt: z.string().optional(),
});

export const mvpBuildDraftSchema = z.object({
  processStep: z.enum(['confirm', 'started', 'failed']).default('confirm'),
  studioProjectId: z.string().optional(),
  /** Studio /api/mvp-apps resource id */
  mvpAppId: z.string().optional(),
  studioSlug: z.string().optional(),
  pgSchema: z.string().optional(),
  dryRun: z.boolean().default(true),
  startedAt: z.string().optional(),
  lastError: z.string().optional(),
  briefHash: z.string().optional(),
  appUrl: z.string().optional(),
  ingestTokenId: z.string().optional(),
  ingestTokenHash: z.string().optional(),
});

export const founderMilestoneIdSchema = z.enum([
  'workspace',
  'design',
  'plan',
  'build',
  'publish',
  'live',
]);

export const buildProgressMilestoneSchema = z.object({
  milestoneId: founderMilestoneIdSchema,
  label: z.string(),
  status: z.enum(['pending', 'active', 'done', 'error']),
  studioStage: z.string().optional(),
});

export const buildProgressDraftSchema = z.object({
  milestones: z.array(buildProgressMilestoneSchema).default([]),
  appUrl: z.string().optional(),
  technical: z
    .object({
      githubUrl: z.string().optional(),
      agentId: z.string().optional(),
      lastMessage: z.string().optional(),
    })
    .optional(),
  celebratedLiveAt: z.string().optional(),
});

export const softLaunchCohortMemberSchema = z.object({
  id: z.string(),
  email: z.string().optional(),
  invitedAt: z.string(),
  activatedAt: z.string().optional(),
  lastLoginAt: z.string().optional(),
  retainedD14: z.boolean().optional(),
  retainedD30: z.boolean().optional(),
});

export const mvpLaunchMasterSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  releaseName: z.string(),
  urls: z.object({
    homepage: z.string().optional(),
    signup: z.string().optional(),
    login: z.string().optional(),
  }),
  studioProjectId: z.string().optional(),
  pgSchema: z.string().optional(),
  funnelSummary: z.object({
    views: z.number(),
    signups: z.number(),
    logins: z.number(),
    windowStart: z.string(),
    windowEnd: z.string(),
  }),
  retention: z.object({
    day14Rate: z.number().nullable(),
    day30Rate: z.number().nullable(),
    targetMin: z.number(),
    targetStretch: z.number(),
  }),
  cohort: z.array(softLaunchCohortMemberSchema).default([]),
  readiness: z.object({
    homepageLive: z.boolean(),
    authWorks: z.boolean(),
    ingestHealthy: z.boolean(),
    minActivatedMet: z.boolean(),
    retentionWindowStarted: z.boolean(),
  }),
  lockedAt: z.string(),
});

export type HomepageSectionKind = z.infer<typeof homepageSectionKindSchema>;
export type HomepageSection = z.infer<typeof homepageSectionSchema>;
export type HomepageCopyDraft = z.infer<typeof homepageCopyDraftSchema>;
export type MvpBuildDraft = z.infer<typeof mvpBuildDraftSchema>;
export type FounderMilestoneId = z.infer<typeof founderMilestoneIdSchema>;
export type BuildProgressDraft = z.infer<typeof buildProgressDraftSchema>;
export type SoftLaunchCohortMember = z.infer<typeof softLaunchCohortMemberSchema>;
export type MvpLaunchMaster = z.infer<typeof mvpLaunchMasterSchema>;

export function emptyHomepageCopyDraft(): HomepageCopyDraft {
  return homepageCopyDraftSchema.parse({});
}

export function emptyMvpBuildDraft(): MvpBuildDraft {
  const live =
    process.env.LAUNCHOS_STUDIO_MVP_LIVE === '1' ||
    process.env.LAUNCHOS_STUDIO_MVP_LIVE === 'true';
  return mvpBuildDraftSchema.parse({
    dryRun: !live,
  });
}

export function emptyBuildProgressDraft(): BuildProgressDraft {
  return buildProgressDraftSchema.parse({});
}
