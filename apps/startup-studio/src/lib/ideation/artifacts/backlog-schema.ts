import { z } from 'zod';
import { FREEFORM_IDEA_CAP, IDEATION_ARTIFACT_KEYS } from './keys';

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

export const problemIdeaSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  painSummary: z.string().min(1),
  sources: z.array(problemSourceSchema).min(1),
  sourceNotes: z.string().optional(),
  evidenceRefs: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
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

export const discoveryProbeSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  answer: z.string().optional(),
});

export const fieldTaskSchema = z.object({
  spreadsheetAuditNotes: z.string().optional(),
  peerPainLog: z.string().optional(),
});

export const backlogDraftSchema = z.object({
  probes: z.array(discoveryProbeSchema).default([]),
  fieldTasks: fieldTaskSchema.default({}),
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
});

export type ProblemIdea = z.infer<typeof problemIdeaSchema>;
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
