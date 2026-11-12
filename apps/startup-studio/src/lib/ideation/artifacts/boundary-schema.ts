import { z } from 'zod';
import { primaryMarketRegionSchema } from '@/lib/market/primary-market-region';
import { IDEATION_ARTIFACT_KEYS } from './keys';

export const opportunityGridSpecSchema = z.object({
  targetVertical: z.string().min(1),
  targetBuyerClass: z.string().min(1),
  acvFloorUsd: z.number().int().positive(),
  allowedModels: z.array(z.string()).min(1),
  technicalStackWedge: z.array(z.string()).default([]),
  maxMvpBuildDays: z.number().int().positive(),
  disqualifiedCategories: z.array(z.string()),
  primaryValueVector: z.string().optional(),
  ventureArchetype: z.string().optional(),
  primaryMarketRegion: primaryMarketRegionSchema.optional(),
  mitigationsAttached: z.boolean().default(false),
});

export const boundaryDraftSchema = z.object({
  opportunityGridSpec: opportunityGridSpecSchema.partial().extend({
    targetVertical: z.string().optional(),
    targetBuyerClass: z.string().optional(),
    acvFloorUsd: z.number().int().positive().optional(),
    allowedModels: z.array(z.string()).optional(),
    technicalStackWedge: z.array(z.string()).optional(),
    maxMvpBuildDays: z.number().int().positive().optional(),
    disqualifiedCategories: z.array(z.string()).optional(),
  }),
  confirmed: z.boolean().optional(),
});

export const boundaryLockedSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  ingestedPhase1Ref: z.string(),
  opportunityGridSpec: opportunityGridSpecSchema,
  searchBoundaryUnlocked: z.literal(true),
  founderConfirmedAt: z.string().datetime(),
});

export type OpportunityGridSpec = z.infer<typeof opportunityGridSpecSchema>;
export type BoundaryDraft = z.infer<typeof boundaryDraftSchema>;
export type BoundaryLocked = z.infer<typeof boundaryLockedSchema>;

export function emptyBoundaryDraft(): BoundaryDraft {
  return { opportunityGridSpec: {}, confirmed: false };
}

export const BOUNDARY_ARTIFACT_KEY = IDEATION_ARTIFACT_KEYS.boundary;
