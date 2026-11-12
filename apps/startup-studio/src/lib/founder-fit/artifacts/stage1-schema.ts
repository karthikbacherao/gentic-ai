import { z } from 'zod';
import { primaryMarketRegionSchema } from '@/lib/market/primary-market-region';

export const profileLinksSchema = z.object({
  linkedinUrl: z.string().trim().url().optional().or(z.literal('')),
  githubUrl: z.string().trim().url().optional().or(z.literal('')),
  portfolioUrl: z.string().trim().url().optional().or(z.literal('')),
  twitterUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const profileMirrorSchema = z.object({
  domainTenure: z.string().trim().min(1).max(500),
  techStack: z.string().trim().min(1).max(500),
  distribution: z.string().trim().min(1).max(500),
  verifiedByFounder: z.boolean(),
});

export const profileBaselinesSchema = z.object({
  functionalSuperpower: z.enum([
    'full_stack_ai',
    'enterprise_sales',
    'product_ux',
    'domain_ops',
  ]),
  warmNetworkBand: z.enum(['0_2', '3_10', '11_25', '25_plus']),
  runwayMonths: z.number().int().min(0).max(120),
  commitmentLevel: z.enum(['full_time', 'part_time', 'side_hustle']),
  validationBudget: z.enum(['0_500', '500_2500', '2500_plus']),
  /** Primary geo for research routing (Ideation + Market Research). */
  primaryMarketRegion: primaryMarketRegionSchema,
  executionHistory: z.string().trim().min(1).max(2000),
});

export const profileGovernanceSchema = z.object({
  ventureArchetype: z.enum(['venture_scale', 'bootstrapped_cashflow', 'side_hustle']),
  richVsKing: z.enum(['rich', 'king']),
  dilutionOpenness: z.enum(['high', 'selective', 'zero']),
});

export const profileAgentModeSchema = z.object({
  selectedSuperpowers: z
    .array(
      z.enum(['gatekeeper', 'research', 'gtm_sdr', 'technical_architect']),
    )
    .min(1)
    .max(2),
  pushbackIntensity: z.enum(['high', 'moderate', 'low']),
});

const stage1MirrorDraftSchema = profileMirrorSchema.partial().extend({
  domainTenure: z.string().optional().default(''),
  techStack: z.string().optional().default(''),
  distribution: z.string().optional().default(''),
  verifiedByFounder: z.boolean().optional().default(false),
});

const stage1BaselinesDraftSchema = profileBaselinesSchema.partial().extend({
  runwayMonths: z.number().int().min(0).max(120).optional(),
  executionHistory: z.string().optional().default(''),
});

const stage1AgentModeDraftSchema = profileAgentModeSchema.partial().extend({
  selectedSuperpowers: z
    .array(z.enum(['gatekeeper', 'research', 'gtm_sdr', 'technical_architect']))
    .max(2)
    .optional()
    .default([]),
});

/** Draft may be partial while editing. */
export const stage1ProfileDraftSchema = z.object({
  links: profileLinksSchema.default({}),
  uploadId: z.string().optional().nullable(),
  resumeFilename: z.string().optional().nullable(),
  mirror: stage1MirrorDraftSchema.default({}),
  baselines: stage1BaselinesDraftSchema.default({}),
  governance: profileGovernanceSchema.partial().default({}),
  agentMode: stage1AgentModeDraftSchema.default({}),
});

export const stage1ProfileCompleteSchema = z
  .object({
    links: profileLinksSchema,
    uploadId: z.string().optional().nullable(),
    resumeFilename: z.string().optional().nullable(),
    mirror: profileMirrorSchema,
    baselines: profileBaselinesSchema,
    governance: profileGovernanceSchema,
    agentMode: profileAgentModeSchema,
  })
  .superRefine((data, ctx) => {
    const hasResume = Boolean(data.uploadId || data.resumeFilename);
    if (!hasResume) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Upload a Resume/CV or detailed bio document to continue.',
        path: ['uploadId'],
      });
    }
    if (!data.mirror.verifiedByFounder) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Confirm your profile mirror before continuing.',
        path: ['mirror', 'verifiedByFounder'],
      });
    }
  });

export type Stage1ProfileDraft = z.infer<typeof stage1ProfileDraftSchema>;
export type Stage1ProfileComplete = z.infer<typeof stage1ProfileCompleteSchema>;

export function emptyStage1Draft(): Stage1ProfileDraft {
  return stage1ProfileDraftSchema.parse({});
}

export const PROFILE_FORM_PAGE_IDS = [
  'ingestion',
  'mirror',
  'baselines',
  'scope',
] as const;

export type ProfileFormPageId = (typeof PROFILE_FORM_PAGE_IDS)[number];

export function isProfileFormPageId(value: string | null | undefined): value is ProfileFormPageId {
  return Boolean(value && (PROFILE_FORM_PAGE_IDS as readonly string[]).includes(value));
}

/** Page-level validation before advancing within Stage 1. */
export function validateProfileFormPage(
  page: ProfileFormPageId,
  draft: Stage1ProfileDraft,
): string | null {
  if (page === 'ingestion') {
    const hasResume = Boolean(draft.uploadId || draft.resumeFilename);
    if (!hasResume) {
      return 'Upload a Resume/CV or detailed bio document to continue.';
    }
    return null;
  }

  if (page === 'mirror') {
    const mirror = profileMirrorSchema.safeParse(draft.mirror);
    if (!mirror.success) {
      return mirror.error.issues[0]?.message || 'Complete all Instant Profile Mirror fields.';
    }
    if (!draft.mirror.verifiedByFounder) {
      return 'Confirm your Instant Profile Mirror before continuing.';
    }
    return null;
  }

  if (page === 'baselines') {
    const baselines = profileBaselinesSchema.safeParse(draft.baselines);
    if (!baselines.success) {
      return baselines.error.issues[0]?.message || 'Complete all baseline inputs.';
    }
    return null;
  }

  const governance = profileGovernanceSchema.safeParse(draft.governance);
  if (!governance.success) {
    return governance.error.issues[0]?.message || 'Complete the Venture Scope & HBS questions.';
  }
  const agent = profileAgentModeSchema.safeParse(draft.agentMode);
  if (!agent.success) {
    return agent.error.issues[0]?.message || 'Select agent superpowers and pushback intensity.';
  }
  return null;
}

export function deriveKingScore(governance: {
  richVsKing?: string;
  dilutionOpenness?: string;
}): number {
  let score = 0.5;
  if (governance.richVsKing === 'king') score += 0.25;
  if (governance.richVsKing === 'rich') score -= 0.25;
  if (governance.dilutionOpenness === 'zero') score += 0.2;
  if (governance.dilutionOpenness === 'selective') score += 0.05;
  if (governance.dilutionOpenness === 'high') score -= 0.2;
  return Math.min(1, Math.max(0, Number(score.toFixed(2))));
}

export const STAGE1_ARTIFACT_KEY = 'stage_1_profile_ambition' as const;
