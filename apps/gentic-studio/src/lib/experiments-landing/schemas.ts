import { z } from 'zod';

const sectionSchema = z.object({
  key: z.string().trim().min(1).max(48),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().max(2000).optional(),
  bullets: z.array(z.string().trim().min(1).max(280)).max(8).optional(),
});

const productContextSchema = z.object({
  productName: z.string().trim().max(120).optional(),
  oneLiner: z.string().trim().max(280).optional(),
  problem: z.string().trim().max(500).optional(),
  audience: z.string().trim().max(280).optional(),
  industry: z.string().trim().max(120).optional(),
  valueProps: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
  differentiation: z.string().trim().max(500).optional(),
});

const armCopySchema = z.object({
  hero: z.string().trim().min(1),
  subhead: z.string().trim().min(1),
  proofBullets: z.array(z.string().trim().min(1)).min(1),
  ctaLabel: z.string().trim().min(1),
  waitlistFraming: z.string().trim().min(1),
  surveyQuestions: z.tuple([z.string().trim().min(1), z.string().trim().min(1), z.string().trim().min(1)]),
  faqAeo: z.array(z.object({ q: z.string().trim().min(1), a: z.string().trim().min(1) })).min(1),
  seo: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    ogImageHint: z.string().trim().optional(),
  }),
  sections: z.array(sectionSchema).max(5).optional(),
});

const armSchema = z.object({
  expId: z.string().trim().min(1),
  icpId: z.string().trim().min(1),
  hypId: z.string().trim().min(1),
  path: z.string().trim().regex(/^\//, 'path must start with /'),
  utmCampaign: z.string().trim().min(1),
  copy: armCopySchema,
});

export const createExperimentLandingSchema = z.object({
  tenantId: z.string().trim().min(1),
  founderUserId: z.string().trim().min(1),
  launchOsProjectId: z.string().trim().min(1),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/, 'slug must be lowercase alphanumeric with hyphens'),
  title: z.string().trim().min(2).max(160),
  arms: z.array(armSchema).min(1).max(8),
  eventIngestUrl: z.string().url(),
  ingestToken: z.string().trim().min(8),
  locale: z.string().trim().min(2).max(16).optional(),
  productContext: productContextSchema.optional(),
});

export type CreateExperimentLandingInput = z.infer<typeof createExperimentLandingSchema>;