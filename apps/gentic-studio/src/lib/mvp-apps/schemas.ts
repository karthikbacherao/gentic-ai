import { z } from 'zod';

const homepageSectionSchema = z.object({
  id: z.string().min(1),
  kind: z.string().min(1),
  headline: z.string(),
  body: z.string(),
  ctaLabel: z.string().optional(),
  ctaHrefHint: z.string().optional(),
  bullets: z.array(z.string()).optional(),
});

export const createMvpAppSchema = z.object({
  launchOsProjectId: z.string().min(3).max(200),
  briefHash: z.string().min(4).max(128),
  title: z.string().trim().min(2).max(120),
  pitch: z.string().trim().min(10).max(65_000),
  tier: z.enum(['mvp', 'startup', 'enterprise']).default('mvp'),
  slugHint: z.string().trim().min(2).max(48).optional(),
  skipQuestionnaire: z.literal(true),
  tenantId: z.string().min(1).optional(),
  founderUserId: z.string().min(1).optional(),
  prdMarkdown: z.string().min(20),
  homepage: z.object({
    sections: z.array(homepageSectionSchema).min(5).max(9),
  }),
  features: z
    .array(
      z.object({
        featId: z.string(),
        name: z.string(),
        moscow: z.string(),
        valueSummary: z.string().optional(),
      }),
    )
    .default([]),
  journeys: z
    .array(
      z.object({
        ujId: z.string(),
        persona: z.string(),
        ahaOutcome: z.string(),
        featIds: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  nfrNotes: z.string().optional(),
  measurement: z.object({
    ingestUrl: z.string().url(),
    ingestToken: z.string().min(8),
    events: z.array(z.enum(['mvp_page_view', 'mvp_signup', 'mvp_login'])).min(1),
  }),
});

export type CreateMvpAppInput = z.infer<typeof createMvpAppSchema>;
