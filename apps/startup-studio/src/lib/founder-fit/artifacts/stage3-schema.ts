import { z } from 'zod';

export const COMPETENCY_IDS = [
  'tech',
  'gtm',
  'domain',
  'product_ux',
  'ops',
  'capital',
] as const;

export type CompetencyId = (typeof COMPETENCY_IDS)[number];

const selfScore = z.number().int().min(1).max(5);

export const competencySelfEvalsSchema = z.object({
  tech: selfScore,
  gtm: selfScore,
  domain: selfScore,
  product_ux: selfScore,
  ops: selfScore,
  capital: selfScore,
});

export const ikigaiNarrativesSchema = z.object({
  zeroCapitalProblem: z.string().trim().min(1).max(2000),
  zeroIncomeResilience: z.string().trim().min(1).max(2000),
  effortlessWork: z.string().trim().min(1).max(2000),
});

export const stage3CapabilityDraftSchema = z.object({
  selfEvals: competencySelfEvalsSchema.partial().default({}),
  ikigai: ikigaiNarrativesSchema.partial().extend({
    zeroCapitalProblem: z.string().optional().default(''),
    zeroIncomeResilience: z.string().optional().default(''),
    effortlessWork: z.string().optional().default(''),
  }).default({}),
  acknowledged: z.boolean().optional().default(false),
});

export const stage3CapabilityCompleteSchema = z.object({
  selfEvals: competencySelfEvalsSchema,
  ikigai: ikigaiNarrativesSchema,
  acknowledged: z.boolean().optional(),
});

export type Stage3CapabilityDraft = z.infer<typeof stage3CapabilityDraftSchema>;
export type Stage3CapabilityComplete = z.infer<typeof stage3CapabilityCompleteSchema>;

export function emptyStage3Draft(): Stage3CapabilityDraft {
  return stage3CapabilityDraftSchema.parse({});
}

export const STAGE3_ARTIFACT_KEY = 'stage_3_capability_passion' as const;
