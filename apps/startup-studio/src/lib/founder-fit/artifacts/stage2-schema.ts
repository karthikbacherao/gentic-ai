import { z } from 'zod';

export const mindsetAnchorsSchema = z.object({
  spark: z.enum(['build_tech', 'solve_domain', 'win_market', 'ride_wave', 'mission']),
  pivotPersist: z.enum(['persist_hard', 'pivot_fast', 'iterate_narrow']),
  speedPerfection: z.enum(['ship_ugly', 'craft_first', 'balanced']),
  allocation50k: z.enum(['build_product', 'buy_distribution', 'domain_access', 'runway']),
  defensibilityLocus: z.enum(['tech_moat', 'domain_data', 'brand_network', 'speed_ops']),
});

export const mindsetProbeAnswerSchema = z.object({
  probeId: z.string().min(1),
  answer: z.string().trim().min(1).max(4000),
});

export const stage2MindsetDraftSchema = z.object({
  anchors: mindsetAnchorsSchema.partial().default({}),
  probeAnswers: z.array(mindsetProbeAnswerSchema).default([]),
  selectedProbeIds: z.array(z.string()).default([]),
  acknowledged: z.boolean().optional().default(false),
});

export const stage2MindsetCompleteSchema = z
  .object({
    anchors: mindsetAnchorsSchema,
    probeAnswers: z.array(mindsetProbeAnswerSchema).min(5).max(5),
    selectedProbeIds: z.array(z.string()).min(5).max(5),
    acknowledged: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const answered = new Set(data.probeAnswers.map((row) => row.probeId));
    for (const id of data.selectedProbeIds) {
      if (!answered.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missing answer for probe ${id}`,
          path: ['probeAnswers'],
        });
      }
    }
    for (const row of data.probeAnswers) {
      if (!row.answer.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'All probe answers are required',
          path: ['probeAnswers'],
        });
      }
    }
  });

export type Stage2MindsetDraft = z.infer<typeof stage2MindsetDraftSchema>;
export type Stage2MindsetComplete = z.infer<typeof stage2MindsetCompleteSchema>;

export function emptyStage2Draft(): Stage2MindsetDraft {
  return stage2MindsetDraftSchema.parse({});
}

export const STAGE2_ARTIFACT_KEY = 'stage_2_mindset_archetype' as const;
