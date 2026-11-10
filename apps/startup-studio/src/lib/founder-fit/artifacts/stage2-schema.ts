import { z } from 'zod';

const vectorChoice = z.enum([
  'tech_driven',
  'domain_driven',
  'gtm_driven',
  'trend_driven',
  'mission_driven',
]);

export const mindsetAnchorsSchema = z.object({
  spark: vectorChoice,
  pivotPersist: vectorChoice,
  speedPerfection: z.enum([
    'extremely_comfortable',
    'moderately_comfortable',
    'uncomfortable',
  ]),
  allocation50k: vectorChoice,
  defensibilityLocus: vectorChoice,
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

/** Map pre-verbatim Stage 2 option ids onto the current vector enums. */
const LEGACY_VECTOR: Record<string, z.infer<typeof vectorChoice>> = {
  build_tech: 'tech_driven',
  solve_domain: 'domain_driven',
  win_market: 'gtm_driven',
  ride_wave: 'trend_driven',
  mission: 'mission_driven',
  tech_moat: 'tech_driven',
  domain_data: 'domain_driven',
  brand_network: 'gtm_driven',
  speed_ops: 'trend_driven',
  build_product: 'tech_driven',
  buy_distribution: 'gtm_driven',
  domain_access: 'domain_driven',
  runway: 'mission_driven',
  persist_hard: 'mission_driven',
  pivot_fast: 'trend_driven',
  iterate_narrow: 'gtm_driven',
};

const LEGACY_SPEED: Record<string, 'extremely_comfortable' | 'moderately_comfortable' | 'uncomfortable'> =
  {
    ship_ugly: 'extremely_comfortable',
    balanced: 'moderately_comfortable',
    craft_first: 'uncomfortable',
  };

function mapVector(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return LEGACY_VECTOR[value] ?? value;
}

/** Normalize stored Stage 2 drafts (including legacy option ids) for scoring. */
export function coerceStage2Draft(input: Stage2MindsetDraft): Stage2MindsetDraft {
  const anchors = input.anchors || {};
  return {
    ...input,
    anchors: {
      ...anchors,
      spark: mapVector(anchors.spark) as Stage2MindsetDraft['anchors']['spark'],
      pivotPersist: mapVector(anchors.pivotPersist) as Stage2MindsetDraft['anchors']['pivotPersist'],
      allocation50k: mapVector(anchors.allocation50k) as Stage2MindsetDraft['anchors']['allocation50k'],
      defensibilityLocus: mapVector(
        anchors.defensibilityLocus,
      ) as Stage2MindsetDraft['anchors']['defensibilityLocus'],
      speedPerfection:
        typeof anchors.speedPerfection === 'string'
          ? ((LEGACY_SPEED[anchors.speedPerfection] ??
              anchors.speedPerfection) as Stage2MindsetDraft['anchors']['speedPerfection'])
          : anchors.speedPerfection,
    },
  };
}

export const STAGE2_ARTIFACT_KEY = 'stage_2_mindset_archetype' as const;
