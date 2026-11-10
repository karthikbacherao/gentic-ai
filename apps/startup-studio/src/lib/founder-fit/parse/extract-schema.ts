import { z } from 'zod';

/** Structured founder profile fields inferred from resume markdown. */
export const resumeExtractSchema = z.object({
  domainTenure: z.string().trim().max(500).default(''),
  techStack: z.string().trim().max(500).default(''),
  distribution: z.string().trim().max(500).default(''),
  /** Past ~24 month execution log — Baseline Input 5. */
  executionHistory: z.string().trim().max(2000).default(''),
  functionalSuperpowerHint: z
    .enum(['full_stack_ai', 'enterprise_sales', 'product_ux', 'domain_ops'])
    .optional()
    .nullable(),
  summary: z.string().trim().max(1000).optional().default(''),
});

export type ResumeExtract = z.infer<typeof resumeExtractSchema>;

export function emptyResumeExtract(): ResumeExtract {
  return resumeExtractSchema.parse({});
}
