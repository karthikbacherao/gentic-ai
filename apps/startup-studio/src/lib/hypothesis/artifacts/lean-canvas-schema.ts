import { z } from 'zod';
import {
  businessPathwayIdSchema,
  DEFAULT_BUSINESS_PATHWAY,
} from './pathways';
import { CANVAS_ARTIFACT_KEY } from './keys';

export { CANVAS_ARTIFACT_KEY };

export const canvasBlockKeySchema = z.enum([
  'problem',
  'customerSegments',
  'uniqueValueProposition',
  'solution',
  'channels',
  'revenueStreams',
  'costStructure',
  'keyMetrics',
  'unfairAdvantage',
]);

export const canvasBlockSchema = z.object({
  key: canvasBlockKeySchema,
  title: z.string(),
  teaserBullets: z.array(z.string()).max(3).default([]),
  bodyMarkdown: z.string().default(''),
  evidenceRefs: z.array(z.string()).default([]),
});

export const moatSchema = z.object({
  immediate: z.array(z.string()).default([]),
  longRun: z.array(z.string()).default([]),
});

/** Pathway B1 — Ash Maurya Lean Canvas + NFX moats */
export const b1FormSchema = z.object({
  blocks: z.array(canvasBlockSchema).length(9),
  moats: moatSchema,
});

/** Pathway B2 — Osterwalder BMC */
export const b2FormSchema = z.object({
  keyPartners: z.string().min(1),
  keyActivities: z.string().min(1),
  keyResources: z.string().min(1),
  valuePropositions: z.string().min(1),
  customerRelationships: z.string().min(1),
  channels: z.string().min(1),
  customerSegments: z.string().min(1),
  costStructure: z.string().min(1),
  revenueStreams: z.string().min(1),
});

/** Pathway B3 — Sequoia unit economics */
export const b3FormSchema = z.object({
  tamNarrative: z.string().min(1),
  ndrTargetPercent: z.number().positive(),
  cacPaybackMonths: z.number().positive(),
  grossMarginTargetPercent: z.number().positive(),
  pathTo100mArr: z.string().min(1),
  year1SomArrUsd: z.number().nonnegative().optional(),
});

/** Pathway B4 — YC default alive / ramen */
export const b4FormSchema = z.object({
  monthlyBurnUsd: z.number().nonnegative(),
  wowGrowthPercent: z.number(),
  monthsToRamen: z.number().positive(),
  personalRunwayMonths: z.number().positive(),
  ramenRevenueTargetUsd: z.number().positive(),
  notes: z.string().default(''),
});

/** Per-block questionnaire answers (UX); synced into bodyMarkdown/teasers. */
export const blockAnswersSchema = z.record(z.string(), z.record(z.string(), z.string()));

export const leanCanvasDraftSchema = z.object({
  businessPathwayId: businessPathwayIdSchema.default(DEFAULT_BUSINESS_PATHWAY),
  pathwayOverrideReason: z.string().optional(),
  formulationRef: z.string().optional(),
  /** Maurya block questionnaire answers keyed by block key → questionId → answer */
  blockAnswers: blockAnswersSchema.optional(),
  b1: z
    .object({
      blocks: z.array(canvasBlockSchema).optional(),
      moats: moatSchema.optional(),
    })
    .optional(),
  b2: b2FormSchema.partial().optional(),
  b3: b3FormSchema.partial().optional(),
  b4: b4FormSchema.partial().optional(),
});

export const stage52LeanCanvasSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  businessPathwayId: businessPathwayIdSchema,
  pathwayOverrideReason: z.string().optional(),
  formulationRef: z.string(),
  b1: b1FormSchema.optional(),
  b2: b2FormSchema.optional(),
  b3: b3FormSchema.optional(),
  b4: b4FormSchema.optional(),
  executiveMemoMarkdown: z.string().optional(),
});

export type CanvasBlockKey = z.infer<typeof canvasBlockKeySchema>;
export type CanvasBlock = z.infer<typeof canvasBlockSchema>;
export type Moats = z.infer<typeof moatSchema>;
export type B1Form = z.infer<typeof b1FormSchema>;
export type B2Form = z.infer<typeof b2FormSchema>;
export type B3Form = z.infer<typeof b3FormSchema>;
export type B4Form = z.infer<typeof b4FormSchema>;
export type LeanCanvasDraft = z.infer<typeof leanCanvasDraftSchema>;
export type Stage52LeanCanvas = z.infer<typeof stage52LeanCanvasSchema>;

const BLOCK_TITLES: Record<CanvasBlockKey, string> = {
  problem: 'Problem',
  customerSegments: 'Customer Segments',
  uniqueValueProposition: 'Unique Value Proposition',
  solution: 'Solution',
  channels: 'Channels',
  revenueStreams: 'Revenue Streams',
  costStructure: 'Cost Structure',
  keyMetrics: 'Key Metrics',
  unfairAdvantage: 'Unfair Advantage',
};

export const MAURYA_BLOCK_ORDER: CanvasBlockKey[] = [
  'problem',
  'solution',
  'uniqueValueProposition',
  'unfairAdvantage',
  'customerSegments',
  'keyMetrics',
  'channels',
  'costStructure',
  'revenueStreams',
];

export function emptyMauryaBlocks(): CanvasBlock[] {
  return MAURYA_BLOCK_ORDER.map((key) => ({
    key,
    title: BLOCK_TITLES[key],
    teaserBullets: [],
    bodyMarkdown: '',
    evidenceRefs: [],
  }));
}

export function emptyLeanCanvasDraft(): LeanCanvasDraft {
  return {
    businessPathwayId: DEFAULT_BUSINESS_PATHWAY,
    b1: {
      blocks: emptyMauryaBlocks(),
      moats: { immediate: [], longRun: [] },
    },
  };
}

export function validateCanvasForLock(draft: LeanCanvasDraft): string | null {
  if (draft.businessPathwayId === 'B1_lean_canvas_nfx') {
    const blocks = draft.b1?.blocks;
    if (!blocks || blocks.length !== 9) return 'Lean Canvas requires all 9 blocks';
    for (const b of blocks) {
      if (!b.bodyMarkdown?.trim()) return `Lean Canvas block "${b.title}" is empty`;
    }
    const moats = draft.b1?.moats;
    if (!moats?.immediate?.length || !moats?.longRun?.length) {
      return 'Immediate and long-run moats each need ≥1 item';
    }
    const parsed = b1FormSchema.safeParse(draft.b1);
    if (!parsed.success) return 'Pathway B1 Lean Canvas form is incomplete';
  }
  if (draft.businessPathwayId === 'B2_osterwalder_bmc') {
    const parsed = b2FormSchema.safeParse(draft.b2);
    if (!parsed.success) return 'Pathway B2 Osterwalder BMC form is incomplete';
  }
  if (draft.businessPathwayId === 'B3_sequoia_unit_econ') {
    const parsed = b3FormSchema.safeParse(draft.b3);
    if (!parsed.success) return 'Pathway B3 Sequoia unit-economics form is incomplete';
  }
  if (draft.businessPathwayId === 'B4_yc_default_alive') {
    const parsed = b4FormSchema.safeParse(draft.b4);
    if (!parsed.success) return 'Pathway B4 Default Alive form is incomplete';
  }
  return null;
}

export function teasersFromBody(bodyMarkdown: string): string[] {
  const lines = bodyMarkdown
    .split('\n')
    .map((l) => l.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);
  return lines.slice(0, 3);
}
