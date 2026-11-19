import { z } from 'zod';

export const fmfDomainAnchorsSchema = z.object({
  broadIndustry: z.enum([
    'proptech',
    'fintech',
    'healthtech',
    'devtools',
    'ecommerce',
    'b2b_saas',
    'climate',
    'edtech',
    'hrtech',
    'legaltech',
    'insurtech',
    'logistics',
    'manufacturing',
    'media',
    'govtech',
    'other',
  ]),
  /** Required when broadIndustry === 'other' — freeform sector label. */
  broadIndustryOther: z.string().trim().max(160).optional(),
  buyerClass: z.enum(['enterprise', 'mid_market', 'smb', 'prosumer_developer']),
  primaryValueVector: z.enum([
    'cost_reduction',
    'revenue_expansion',
    'risk_compliance',
    'workflow_productivity',
  ]),
});

export const stage4FmfDraftSchema = z.object({
  anchors: fmfDomainAnchorsSchema.partial().default({}),
});

export const stage4FmfCompleteSchema = z
  .object({
    anchors: fmfDomainAnchorsSchema,
  })
  .superRefine((value, ctx) => {
    if (value.anchors.broadIndustry === 'other') {
      const other = (value.anchors.broadIndustryOther || '').trim();
      if (other.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Describe your industry when selecting Other.',
          path: ['anchors', 'broadIndustryOther'],
        });
      }
    }
  });

export type Stage4FmfDraft = z.infer<typeof stage4FmfDraftSchema>;
export type Stage4FmfComplete = z.infer<typeof stage4FmfCompleteSchema>;

export function emptyStage4Draft(): Stage4FmfDraft {
  return stage4FmfDraftSchema.parse({});
}

/** Map pre-verbatim Stage 4 option ids onto current enums. */
export function coerceStage4Draft(input: Stage4FmfDraft): Stage4FmfDraft {
  const anchors = input.anchors || {};
  const industryMap: Record<string, string> = {
    healthcare: 'healthtech',
    commerce: 'ecommerce',
  };
  const buyerMap: Record<string, string> = {
    consumer: 'prosumer_developer',
    developer: 'prosumer_developer',
  };
  const valueMap: Record<string, string> = {
    revenue_growth: 'revenue_expansion',
    speed_automation: 'workflow_productivity',
    experience: 'workflow_productivity',
  };

  return {
    ...input,
    anchors: {
      ...anchors,
      broadIndustry:
        typeof anchors.broadIndustry === 'string'
          ? ((industryMap[anchors.broadIndustry] ??
              anchors.broadIndustry) as Stage4FmfDraft['anchors']['broadIndustry'])
          : anchors.broadIndustry,
      buyerClass:
        typeof anchors.buyerClass === 'string'
          ? ((buyerMap[anchors.buyerClass] ??
              anchors.buyerClass) as Stage4FmfDraft['anchors']['buyerClass'])
          : anchors.buyerClass,
      primaryValueVector:
        typeof anchors.primaryValueVector === 'string'
          ? ((valueMap[anchors.primaryValueVector] ??
              anchors.primaryValueVector) as Stage4FmfDraft['anchors']['primaryValueVector'])
          : anchors.primaryValueVector,
    },
  };
}

export const FMF_FORM_PAGE_IDS = ['industry', 'buyer', 'value'] as const;

export type FmfFormPageId = (typeof FMF_FORM_PAGE_IDS)[number];

export function isFmfFormPageId(value: string | null | undefined): value is FmfFormPageId {
  return Boolean(value && (FMF_FORM_PAGE_IDS as readonly string[]).includes(value));
}

/** Page-level validation before advancing within Stage 4. */
export function validateFmfFormPage(
  page: FmfFormPageId,
  draft: Stage4FmfDraft,
): string | null {
  if (page === 'industry') {
    if (!draft.anchors.broadIndustry) {
      return 'Select a broad industry or sector to continue.';
    }
    if (
      draft.anchors.broadIndustry === 'other' &&
      (draft.anchors.broadIndustryOther || '').trim().length < 2
    ) {
      return 'Describe your industry or sector to continue.';
    }
    return null;
  }
  if (page === 'buyer') {
    if (!draft.anchors.buyerClass) {
      return 'Select a target buyer class to continue.';
    }
    return null;
  }
  if (!draft.anchors.primaryValueVector) {
    return 'Select a primary value vector to continue.';
  }
  return null;
}

export const STAGE4_ARTIFACT_KEY = 'stage_4_fmf_synthesis' as const;
export const PHASE1_MASTER_ARTIFACT_KEY = 'phase_1_master' as const;
