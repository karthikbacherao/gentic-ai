import { z } from 'zod';
import { CANVAS_ARTIFACT_KEY } from './keys';

export { CANVAS_ARTIFACT_KEY };

export const leanCanvasBlocksSchema = z.object({
  problem: z.string().default(''),
  customerSegments: z.string().default(''),
  uniqueValueProposition: z.string().default(''),
  solution: z.string().default(''),
  channels: z.string().default(''),
  revenueStreams: z.string().default(''),
  costStructure: z.string().default(''),
  keyMetrics: z.string().default(''),
  unfairAdvantage: z.string().default(''),
});

export const leanCanvasDraftSchema = z.object({
  blocks: leanCanvasBlocksSchema.default({
    problem: '',
    customerSegments: '',
    uniqueValueProposition: '',
    solution: '',
    channels: '',
    revenueStreams: '',
    costStructure: '',
    keyMetrics: '',
    unfairAdvantage: '',
  }),
  beachheadSegmentIds: z.array(z.string()).default([]),
  solutionGuardrails: z.array(z.string()).default([]),
});

export const stage51LeanCanvasSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  schemaVersion: z.literal('5.1.0'),
  phase4Ref: z.string(),
  blocks: z.object({
    problem: z.string().min(1),
    customerSegments: z.string().min(1),
    uniqueValueProposition: z.string().min(1),
    solution: z.string().min(1),
    channels: z.string().min(1),
    revenueStreams: z.string().min(1),
    costStructure: z.string().min(1),
    keyMetrics: z.string().min(1),
    unfairAdvantage: z.string().min(1),
  }),
  beachheadSegmentIds: z.array(z.string()).min(1),
  solutionGuardrails: z.array(z.string()).default([]),
  executiveMemoMarkdown: z.string().optional(),
});

export type LeanCanvasBlocks = z.infer<typeof leanCanvasBlocksSchema>;
export type LeanCanvasDraft = z.infer<typeof leanCanvasDraftSchema>;
export type Stage51LeanCanvas = z.infer<typeof stage51LeanCanvasSchema>;

export function emptyLeanCanvasDraft(): LeanCanvasDraft {
  return {
    blocks: {
      problem: '',
      customerSegments: '',
      uniqueValueProposition: '',
      solution: '',
      channels: '',
      revenueStreams: '',
      costStructure: '',
      keyMetrics: '',
      unfairAdvantage: '',
    },
    beachheadSegmentIds: [],
    solutionGuardrails: [],
  };
}
