import { z } from 'zod';
import { dataConfidenceSchema } from './dossier-schema';
import { PRIMARY_LOG_ARTIFACT_KEY } from './keys';

export const manualTaskTypeSchema = z.enum([
  'bottom_up_account_count',
  'baseline_status_quo_spend',
  'search_demand_intent',
]);

export const generatedInstrumentSchema = z.object({
  kind: z.enum([
    'boolean_search_string',
    'registry_lookup_steps',
    'tally_worksheet',
    'spend_worksheet',
    'keyword_list',
    'short_outreach_blurb',
  ]),
  title: z.string(),
  body: z.string(),
  defaultTool: z.string(),
  optionalPaidUpgrade: z.string().optional(),
});

export const manualTaskSchema = z.object({
  id: z.string(),
  type: manualTaskTypeSchema,
  status: z.enum(['pending', 'in_progress', 'done', 'skipped']),
  recommendedTools: z.array(z.string()).default([]),
  instructions: z.string(),
  instruments: z.array(generatedInstrumentSchema).default([]),
  missingVariableKeys: z.array(z.string()).min(1),
  result: z
    .object({
      verifiedTotalAccounts: z.number().int().nonnegative().optional(),
      verifiedBuyerLeads: z.number().int().nonnegative().optional(),
      statusQuoAnnualCostUsd: z.number().optional(),
      spendMethodNotes: z.string().optional(),
      monthlySearchVolume: z.number().optional(),
      cpcFloorUsd: z.number().optional(),
      searchTrajectory: z.enum(['rising', 'flat', 'declining']).optional(),
      attachmentRefs: z.array(z.string()).default([]),
    })
    .optional(),
});

export const primaryLogDraftSchema = z.object({
  tasks: z.array(manualTaskSchema).default([]),
  mergedVariableConfidence: z.array(dataConfidenceSchema).default([]),
  confidenceBeforePct: z.number().min(0).max(100).optional(),
  confidenceAfterPct: z.number().min(0).max(100).optional(),
});

export const primaryLogLockedSchema = z.object({
  status: z.literal('COMPLETED & LOCKED'),
  dossierRef: z.string(),
  gate: z.object({
    enteredBelowThreshold: z.boolean(),
    thresholdPct: z.literal(70),
    confidenceBeforePct: z.number(),
    confidenceAfterPct: z.number(),
    unlockedSizing: z.boolean(),
  }),
  tasks: z.array(manualTaskSchema),
  mergedVariableConfidence: z.array(dataConfidenceSchema),
  founderVerifiedAt: z.string().datetime(),
  executiveMemoMarkdown: z.string().optional(),
});

export type PrimaryLogDraft = z.infer<typeof primaryLogDraftSchema>;
export type PrimaryLogLocked = z.infer<typeof primaryLogLockedSchema>;
export type ManualTask = z.infer<typeof manualTaskSchema>;

export function emptyPrimaryLogDraft(): PrimaryLogDraft {
  return primaryLogDraftSchema.parse({});
}

export { PRIMARY_LOG_ARTIFACT_KEY };
