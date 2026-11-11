import { z } from 'zod';
import { FREEFORM_IDEA_CAP, IDEATION_ARTIFACT_KEYS } from './keys';

export const discoveryStageSchema = z.enum([
  'freeform',
  'questionnaire',
  'refine',
  'research',
  'final',
]);

export const DISCOVERY_STAGES = discoveryStageSchema.options;

export const problemSourceSchema = z.enum([
  'founder_field_audit',
  'founder_peer_interview',
  'founder_freeform',
  'probe_answer',
  'g2_capterra',
  'reddit_forum',
  'regulatory_monitor',
  'custom_research',
  'agent_synthesis',
]);

export const ideaFlagCodeSchema = z.enum([
  'tarpit',
  'solution_first',
  'low_acv_risk',
  'boundary_violation',
  'framework_mismatch',
  'vague_pain',
  'feature_bloat',
  'n1_bias',
  'consumer_leak',
]);

export const ideaFlagSchema = z.object({
  code: ideaFlagCodeSchema,
  severity: z.enum(['info', 'warning', 'blocker']),
  message: z.string().min(1),
});

export const ideaMaturitySchema = z.enum([
  'seed',
  'initial_draft',
  'research_enriched',
  'final',
]);

export const problemIdeaSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  painSummary: z.string().min(1),
  sources: z.array(problemSourceSchema).min(1),
  sourceNotes: z.string().optional(),
  evidenceRefs: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  /** Lifecycle stage of this backlog idea within Guided Discovery. */
  maturity: ideaMaturitySchema.default('seed'),
  /** First refined problem statement after questionnaire + constraint checks. */
  draftStatement: z.string().optional(),
  /** Data-driven final statement after research enrichment. */
  finalStatement: z.string().optional(),
  flags: z.array(ideaFlagSchema).default([]),
  isTarpit: z.boolean().optional(),
  frameworkAlignment: z.enum(['aligned', 'weak', 'misaligned']).optional(),
});

export const researchTaskSchema = z.object({
  id: z.string(),
  type: z.enum(['g2_capterra', 'reddit_forum', 'regulatory_monitor', 'custom']),
  enabled: z.boolean(),
  params: z.object({
    competitors: z.array(z.string()).optional(),
    communities: z.array(z.string()).optional(),
    keywords: z.array(z.string()).optional(),
    urls: z.array(z.string().url()).optional(),
    focus: z.string().optional(),
  }),
});

export const researchRunConfigSchema = z.object({
  collaborativePlanning: z.boolean().default(false),
  depth: z.enum(['standard', 'deep']).default('standard'),
  tasks: z.array(researchTaskSchema).min(1),
});

export const discoveryProbeOptionSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});

export const discoveryProbeSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  /** Select choices for the dynamic questionnaire. */
  options: z.array(discoveryProbeOptionSchema).default([]),
  selectedOption: z.string().optional(),
  /** Optional freeform elaboration (required when selectedOption is `other`). */
  freeformNote: z.string().optional(),
  /** Composed answer used by refine/prefill (select label + freeform). */
  answer: z.string().optional(),
});

export const fieldTaskSchema = z.object({
  spreadsheetAuditNotes: z.string().optional(),
  peerPainLog: z.string().optional(),
});

export const discoveryTaskKindSchema = z.enum(['framework', 'research']);
export const discoveryTaskStatusSchema = z.enum([
  'todo',
  'in_progress',
  'done',
  'skipped',
  'failed',
]);

export const discoveryTaskSchema = z.object({
  id: z.string().min(1),
  kind: discoveryTaskKindSchema,
  title: z.string().min(1),
  description: z.string().optional(),
  status: discoveryTaskStatusSchema.default('todo'),
  ideaId: z.string().optional(),
  frameworkTaskType: z
    .enum(['questionnaire', 'customer_interview', 'peer_pain_log', 'spreadsheet_audit'])
    .optional(),
  researchTaskId: z.string().optional(),
  researchType: z
    .enum(['g2_capterra', 'reddit_forum', 'regulatory_monitor', 'custom'])
    .optional(),
  notes: z.string().optional(),
  jobId: z.string().optional(),
});

export const backlogDraftSchema = z.object({
  /** Sub-flow cursor inside Guided Discovery (5 stages). */
  discoveryStage: discoveryStageSchema.default('freeform'),
  probes: z.array(discoveryProbeSchema).default([]),
  fieldTasks: fieldTaskSchema.default({}),
  /** Framework + research work items shown in the discovery task table. */
  tasks: z.array(discoveryTaskSchema).default([]),
  researchConfig: researchRunConfigSchema.optional(),
  ideas: z.array(problemIdeaSchema).default([]),
  researchJobIds: z.array(z.string()).default([]),
  scrapedReviewCount: z.number().int().nonnegative().default(0),
  fieldAuditCount: z.number().int().nonnegative().default(0),
});

export const backlogLockedSchema = z.object({
  ideas: z.array(problemIdeaSchema).min(1),
  scrapedReviewCount: z.number().int().nonnegative().default(0),
  fieldAuditCount: z.number().int().nonnegative().default(0),
  researchJobIds: z.array(z.string()).default([]),
  discoveryStage: discoveryStageSchema.default('final'),
});

export type DiscoveryStage = z.infer<typeof discoveryStageSchema>;
export type IdeaFlag = z.infer<typeof ideaFlagSchema>;
export type IdeaMaturity = z.infer<typeof ideaMaturitySchema>;
export type ProblemIdea = z.infer<typeof problemIdeaSchema>;
export type DiscoveryProbe = z.infer<typeof discoveryProbeSchema>;
export type DiscoveryTask = z.infer<typeof discoveryTaskSchema>;
export type ResearchRunConfig = z.infer<typeof researchRunConfigSchema>;
export type BacklogDraft = z.infer<typeof backlogDraftSchema>;
export type BacklogLocked = z.infer<typeof backlogLockedSchema>;

export function emptyBacklogDraft(): BacklogDraft {
  return backlogDraftSchema.parse({});
}

export function countFreeformIdeas(ideas: ProblemIdea[]): number {
  return ideas.filter((idea) => idea.sources.includes('founder_freeform')).length;
}

export function assertFreeformCap(ideas: ProblemIdea[]): string | null {
  if (countFreeformIdeas(ideas) > FREEFORM_IDEA_CAP) {
    return `Freeform ideas are capped at ${FREEFORM_IDEA_CAP}.`;
  }
  return null;
}

export function nextDiscoveryStage(stage: DiscoveryStage): DiscoveryStage | null {
  const index = DISCOVERY_STAGES.indexOf(stage);
  if (index < 0 || index >= DISCOVERY_STAGES.length - 1) return null;
  return DISCOVERY_STAGES[index + 1];
}

export function previousDiscoveryStage(stage: DiscoveryStage): DiscoveryStage | null {
  const index = DISCOVERY_STAGES.indexOf(stage);
  if (index <= 0) return null;
  return DISCOVERY_STAGES[index - 1];
}

export function defaultResearchConfig(): ResearchRunConfig {
  return {
    collaborativePlanning: false,
    depth: 'standard',
    tasks: [
      {
        id: 'reviews',
        type: 'g2_capterra',
        enabled: true,
        params: { competitors: [], keywords: ['painful', 'manual', 'workaround'] },
      },
      {
        id: 'communities',
        type: 'reddit_forum',
        enabled: true,
        params: { communities: [], keywords: ['spreadsheet', 'ops'] },
      },
      {
        id: 'regulatory',
        type: 'regulatory_monitor',
        enabled: false,
        params: { focus: '' },
      },
    ],
  };
}

export const BACKLOG_ARTIFACT_KEY = IDEATION_ARTIFACT_KEYS.backlog;
