import { z } from 'zod';
import { DEFAULT_RETRIEVAL_RANK_WEIGHTS } from './scoring/retrieval-rank';

export const memGraphAgentRoleSchema = z.enum(['sales', 'support']);
export type MemGraphAgentRole = z.infer<typeof memGraphAgentRoleSchema>;

/** How **`processWorkflowEvent`** materializes derived node text per trigger row. */
export const memGraphProcessorModeSchema = z.enum(['heuristic', 'llm', 'template']);
export type MemGraphProcessorMode = z.infer<typeof memGraphProcessorModeSchema>;

export const memGraphLlmTriggerConfigSchema = z.object({
  modelId: z.string().min(1).optional(),
  systemPrompt: z.string().optional(),
  /** Use **`{{sourceText}}`** placeholder for conversation source (required for most prompts). */
  userPromptTemplate: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputChars: z.number().int().min(32).max(8000).optional().default(1024),
});

export type MemGraphLlmTriggerConfig = z.infer<typeof memGraphLlmTriggerConfigSchema>;

export const memGraphHeuristicDistillationSchema = z.enum([
  'facts',
  'preferences',
  'insights',
  /** Single rollup line (delegates to **`template`** when **`processor`** is template). */
  'rollup_distilled',
  /** No heuristic shards — use **`llm`** or **`template`** only. */
  'none',
]);
export type MemGraphHeuristicDistillation = z.infer<
  typeof memGraphHeuristicDistillationSchema
>;

export const memGraphTemplateMaterializationSchema = z.object({
  bodyTemplate: z.string().min(1).default('{{sourceText}}'),
  truncateTo: z.number().int().min(16).max(8000).optional(),
});

export type MemGraphTemplateMaterialization = z.infer<
  typeof memGraphTemplateMaterializationSchema
>;

export const memGraphDistillationTriggerSchema = z.object({
  enabled: z.boolean().default(true),
  strategy: z.enum(['extractive', 'abstractive', 'hybrid']).default('hybrid'),
  outputNodeType: z.string().min(1).default('distilled_fact'),
  targetSpaceName: z.string().min(1),
  minSourceChars: z.number().int().min(1).default(20),
  processor: memGraphProcessorModeSchema.default('heuristic'),
  /**
   * Heuristic extractor kind; when omitted and **`processor === 'heuristic'`**, inferred
   * from **`outputNodeType`** (`preference`, `insight`, else facts).
   */
  heuristicProfile: memGraphHeuristicDistillationSchema.optional(),
  llm: memGraphLlmTriggerConfigSchema.optional(),
  template: memGraphTemplateMaterializationSchema.optional(),
  maxShards: z.number().int().min(1).max(40).optional().default(8),
});

export const memGraphHeuristicDerivationSchema = z.enum([
  /** First sentences of source, capped by **`truncateTo`** in **`template`**. */
  'short_extract',
  'none',
]);

export const memGraphDerivationTriggerSchema = z.object({
  enabled: z.boolean().default(true),
  outputNodeType: z.string().min(1),
  targetSpaceName: z.string().min(1),
  relationType: z.string().min(1).default('derived_from'),
  maxDerivedPerSource: z.number().int().min(1).max(20).default(3),
  minSourceChars: z.number().int().min(1).default(1),
  processor: memGraphProcessorModeSchema.default('heuristic'),
  heuristicProfile: memGraphHeuristicDerivationSchema.optional(),
  llm: memGraphLlmTriggerConfigSchema.optional(),
  template: memGraphTemplateMaterializationSchema.optional(),
});

export type MemGraphDistillationTrigger = z.infer<typeof memGraphDistillationTriggerSchema>;
export type MemGraphDerivationTrigger = z.infer<typeof memGraphDerivationTriggerSchema>;

export const memGraphOnAddRuleSchema = z.object({
  ruleId: z.string().min(1),
  whenNodeTypeIn: z.array(z.string().min(1)).default([]),
  applyTags: z.array(z.string().min(1)).default([]),
  enqueueEventTypes: z.array(z.string().min(1)).default([]),
  reinforcementDelta: z.number().default(0),
  suppressionDelta: z.number().default(0),
});

export const memGraphSpaceOnNodeAddedSchema = z.object({
  distillations: z.array(memGraphDistillationTriggerSchema).default([]),
  derivations: z.array(memGraphDerivationTriggerSchema).default([]),
  rules: z.array(memGraphOnAddRuleSchema).default([]),
});

export type MemGraphSpaceOnNodeAdded = z.infer<
  typeof memGraphSpaceOnNodeAddedSchema
>;

export const memGraphSpaceBehaviorSchema = z.object({
  spaceName: z.string().min(1),
  onNodeAdded: memGraphSpaceOnNodeAddedSchema,
});

export const memGraphQueryResolutionSchema = z.object({
  defaultMode: z.enum(['keyed', 'qna', 'graph', 'graph_semantic']).default('qna'),
  depth: z.number().int().min(1).max(6).default(2),
  maxFanoutPerHop: z.number().int().min(1).max(50).default(20),
  semanticWeight: z.number().min(0).max(1).default(0.5),
  rankWeights: z
    .object({
      relevance: z.number().default(DEFAULT_RETRIEVAL_RANK_WEIGHTS.relevance),
      recency: z.number().default(DEFAULT_RETRIEVAL_RANK_WEIGHTS.recency),
      reinforcement: z.number().default(DEFAULT_RETRIEVAL_RANK_WEIGHTS.reinforcement),
      quality: z.number().default(DEFAULT_RETRIEVAL_RANK_WEIGHTS.quality),
      suppressionPenalty: z.number().default(DEFAULT_RETRIEVAL_RANK_WEIGHTS.suppressionPenalty),
    })
    .default(DEFAULT_RETRIEVAL_RANK_WEIGHTS),
});

export const memGraphRoleActivationSchema = z.object({
  activationMode: z.enum(['keyed', 'qna', 'graph', 'graph_semantic']).default('graph_semantic'),
  defaultDepth: z.number().int().min(1).max(6).default(2),
  defaultFanout: z.number().int().min(1).max(50).default(20),
  includeNodeTypes: z.array(z.string().min(1)).default([]),
  includeTags: z.array(z.string().min(1)).default([]),
  excludeTags: z.array(z.string().min(1)).default([]),
});

export const memGraphBothRolesActivationSchema = z.object({
  sales: memGraphRoleActivationSchema,
  support: memGraphRoleActivationSchema,
});

export const memGraphTenantSpecificActivationSchema = z.object({
  tenantPattern: z.string().min(1),
  activations: memGraphBothRolesActivationSchema,
});

export const memGraphTenantLevelActivationSchema = z.object({
  defaultActivations: memGraphBothRolesActivationSchema,
  tenantSpecificActivations: z.array(memGraphTenantSpecificActivationSchema).default([]),
});

export const memGraphSchema = z.object({
  schemaVersion: z.string().min(1).default('v1'),
  defaultSpaceBehavior: memGraphSpaceOnNodeAddedSchema,
  spaces: z.array(memGraphSpaceBehaviorSchema).default([]),
  queryResolutionDefaults: memGraphQueryResolutionSchema,
  tenantLevelActivation: memGraphTenantLevelActivationSchema,
});

export type MemGraphSchema = z.infer<typeof memGraphSchema>;

/**
 * Default graph behavior:
 * - every space gets baseline distillation + collective derivation
 * - query defaults are role-agnostic and safe for all spaces
 * - tenant activations require both roles (sales + support)
 */
export const DEFAULT_MEM_GRAPH_SCHEMA: MemGraphSchema = memGraphSchema.parse({
  schemaVersion: 'v1',
  defaultSpaceBehavior: {
    distillations: [
      {
        enabled: true,
        strategy: 'hybrid',
        outputNodeType: 'distilled_fact',
        targetSpaceName: 'session:short-term',
        minSourceChars: 20,
      },
    ],
    derivations: [
      {
        enabled: true,
        outputNodeType: 'collective_fact',
        targetSpaceName: 'workspace:general',
        relationType: 'derived_from',
        maxDerivedPerSource: 1,
      },
    ],
    rules: [
      {
        ruleId: 'base-reinforcement-touch',
        whenNodeTypeIn: ['fact', 'raw_turn', 'distilled_fact'],
        applyTags: ['activation:baseline'],
        enqueueEventTypes: ['mem.node.added'],
        reinforcementDelta: 0.02,
        suppressionDelta: 0,
      },
    ],
  },
  spaces: [
    {
      spaceName: 'conversation:summary',
      onNodeAdded: {
        distillations: [
          {
            enabled: true,
            strategy: 'hybrid',
            outputNodeType: 'distilled_fact',
            targetSpaceName: 'conversation:distilled',
            minSourceChars: 80,
            processor: 'heuristic',
            heuristicProfile: 'facts',
            maxShards: 8,
          },
          {
            enabled: true,
            strategy: 'hybrid',
            outputNodeType: 'preference',
            targetSpaceName: 'profile:preferences',
            minSourceChars: 80,
            processor: 'heuristic',
            heuristicProfile: 'preferences',
            maxShards: 6,
          },
          {
            enabled: true,
            strategy: 'hybrid',
            outputNodeType: 'insight',
            targetSpaceName: 'conversation:distilled',
            minSourceChars: 80,
            processor: 'heuristic',
            heuristicProfile: 'insights',
            maxShards: 8,
          },
          {
            enabled: true,
            strategy: 'hybrid',
            outputNodeType: 'distilled_fact',
            targetSpaceName: 'conversation:distilled',
            minSourceChars: 80,
            processor: 'template',
            heuristicProfile: 'none',
            template: {
              bodyTemplate: 'DISTILLED: {{sourceText}}',
              truncateTo: 3200,
            },
          },
        ],
        derivations: [
          {
            enabled: true,
            outputNodeType: 'summary',
            targetSpaceName: 'conversation:distilled',
            relationType: 'derived_from',
            maxDerivedPerSource: 1,
            minSourceChars: 80,
            processor: 'llm',
            heuristicProfile: 'short_extract',
            llm: {
              temperature: 0.35,
              maxOutputChars: 3200,
              userPromptTemplate:
                'Summarize this conversation-memory source in 2-4 concise sentences '
                  + 'for long-term retrieval. Preserve user goals and preferences. '
                  + 'Do not add facts beyond the source. No preamble.\n\n{{sourceText}}',
            },
            template: {
              truncateTo: 3200,
              bodyTemplate: '{{sourceText}}',
            },
          },
        ],
        rules: [
          {
            ruleId: 'conversation-summary-distillation',
            whenNodeTypeIn: ['conversation_summary', 'fact', 'summary'],
            applyTags: ['workflow:conversation_summary_distill'],
            enqueueEventTypes: ['mem.node.added'],
            reinforcementDelta: 0.04,
            suppressionDelta: 0,
          },
        ],
      },
    },
  ],
  queryResolutionDefaults: {
    defaultMode: 'qna',
    depth: 2,
    maxFanoutPerHop: 20,
    semanticWeight: 0.5,
    rankWeights: DEFAULT_RETRIEVAL_RANK_WEIGHTS,
  },
  tenantLevelActivation: {
    defaultActivations: {
      sales: {
        activationMode: 'graph_semantic',
        defaultDepth: 2,
        defaultFanout: 20,
        includeNodeTypes: ['fact', 'distilled_fact', 'preference'],
        includeTags: ['activation:baseline', 'activation:sales'],
        excludeTags: ['suppressed'],
      },
      support: {
        activationMode: 'qna',
        defaultDepth: 1,
        defaultFanout: 12,
        includeNodeTypes: ['fact', 'distilled_fact'],
        includeTags: ['activation:support'],
        excludeTags: ['suppressed'],
      },
    },
    tenantSpecificActivations: [
      {
        tenantPattern: 'sales-*',
        activations: {
          sales: {
            activationMode: 'graph_semantic',
            defaultDepth: 3,
            defaultFanout: 24,
            includeNodeTypes: ['fact', 'distilled_fact', 'preference', 'opportunity_fact'],
            includeTags: ['activation:baseline', 'activation:sales', 'pipeline'],
            excludeTags: ['suppressed'],
          },
          support: {
            activationMode: 'qna',
            defaultDepth: 1,
            defaultFanout: 10,
            includeNodeTypes: ['fact', 'distilled_fact'],
            includeTags: ['activation:support'],
            excludeTags: ['suppressed'],
          },
        },
      },
      {
        tenantPattern: 'support-*',
        activations: {
          sales: {
            activationMode: 'graph',
            defaultDepth: 1,
            defaultFanout: 8,
            includeNodeTypes: ['fact', 'distilled_fact'],
            includeTags: ['activation:sales'],
            excludeTags: ['suppressed'],
          },
          support: {
            activationMode: 'graph_semantic',
            defaultDepth: 3,
            defaultFanout: 24,
            includeNodeTypes: ['fact', 'distilled_fact', 'issue_fact', 'resolution_fact'],
            includeTags: ['activation:baseline', 'activation:support', 'ticket'],
            excludeTags: ['suppressed'],
          },
        },
      },
    ],
  },
});

