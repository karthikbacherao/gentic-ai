import { z } from 'zod';

export const fmfDomainAnchorsSchema = z.object({
  broadIndustry: z.enum([
    'b2b_saas',
    'healthcare',
    'fintech',
    'commerce',
    'climate',
    'other',
  ]),
  buyerClass: z.enum(['smb', 'mid_market', 'enterprise', 'consumer', 'developer']),
  primaryValueVector: z.enum([
    'cost_reduction',
    'revenue_growth',
    'risk_compliance',
    'speed_automation',
    'experience',
  ]),
});

export const stage4FmfDraftSchema = z.object({
  anchors: fmfDomainAnchorsSchema.partial().default({}),
});

export const stage4FmfCompleteSchema = z.object({
  anchors: fmfDomainAnchorsSchema,
});

export type Stage4FmfDraft = z.infer<typeof stage4FmfDraftSchema>;
export type Stage4FmfComplete = z.infer<typeof stage4FmfCompleteSchema>;

export function emptyStage4Draft(): Stage4FmfDraft {
  return stage4FmfDraftSchema.parse({});
}

export const STAGE4_ARTIFACT_KEY = 'stage_4_fmf_synthesis' as const;
export const PHASE1_MASTER_ARTIFACT_KEY = 'phase_1_master' as const;
