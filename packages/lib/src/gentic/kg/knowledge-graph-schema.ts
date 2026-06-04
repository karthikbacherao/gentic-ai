import { z } from 'zod';

/** Tag rule applied by knowledge.post.tag (I9 / K1). */
export const kgTagRuleSchema = z.object({
  documentClass: z.string().min(1),
  applyTags: z.array(z.string().min(1)).default([]),
  applyChunkTags: z.array(z.string().min(1)).default([]),
});

export type KgTagRule = z.infer<typeof kgTagRuleSchema>;

export const kgNerConfigSchema = z.object({
  enabled: z.boolean().default(true),
  extractor: z.enum([`llm`, `heuristic`, `hybrid`]).default(`llm`),
  model: z
    .object({
      provider: z.string().default(`google`),
      modelId: z.string().default(`gemini-3.5-flash`),
      temperature: z.number().min(0).max(2).default(0),
    })
    .default({}),
  entityTypes: z.array(z.string().min(1)).default([
    `ORG`,
    `PERSON`,
    `PRODUCT`,
    `EMAIL`,
  ]),
  minTokenLength: z.number().int().min(2).default(3),
  maxEntitiesPerChunk: z.number().int().min(1).max(40).default(12),
});

export type KgNerConfig = z.infer<typeof kgNerConfigSchema>;

export const kgRelationshipExtractionSchema = z.object({
  enabled: z.boolean().default(true),
  extractor: z.enum([`llm`, `heuristic`, `hybrid`]).default(`llm`),
  model: z
    .object({
      provider: z.string().default(`google`),
      modelId: z.string().default(`gemini-3.5-flash`),
      temperature: z.number().min(0).max(2).default(0),
    })
    .default({}),
  allowedPredicates: z
    .array(z.string().min(1))
    .default([`applies_to`, `depends_on`, `contradicts`, `supports`]),
  minConfidence: z.number().min(0).max(1).default(0.62),
  humanReviewBelow: z.number().min(0).max(1).default(0.72),
});

export type KgRelationshipExtractionConfig = z.infer<
  typeof kgRelationshipExtractionSchema
>;

export const kgDerivationExecutorSchema = z.object({
  executorType: z.enum([`llm`, `heuristic`, `template`, `workflow`]).default(`llm`),
  model: z
    .object({
      provider: z.string().default(`google`),
      modelId: z.string().default(`gemini-3.5-flash`),
      temperature: z.number().min(0).max(2).default(0.2),
    })
    .optional(),
  promptTemplate: z.string().optional(),
  workflowDefinitionKey: z.string().optional(),
  maxOutputTokens: z.number().int().min(64).max(32768).default(2048),
});

export const kgDerivationStepSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean().default(true),
  trigger: z.enum([`onDocumentIngest`, `onDocumentUpdate`, `onSchemaSweep`]).default(
    `onDocumentIngest`,
  ),
  outputNodeType: z.string().min(1),
  inputNodeTypes: z.array(z.string().min(1)).default([`source_chunk`]),
  links: z
    .array(
      z.object({
        type: z.string().min(1),
        toNodeType: z.string().min(1),
      }),
    )
    .default([]),
  gate: z.string().optional(),
  executor: kgDerivationExecutorSchema.default({}),
});

export type KgDerivationStep = z.infer<typeof kgDerivationStepSchema>;

export const kgNodeTypeGenerationSchema = z.object({
  nodeType: z.string().min(1),
  enabled: z.boolean().default(true),
  sourceNodeTypes: z.array(z.string().min(1)).default([`source_chunk`]),
  extractionMode: z.enum([`llm`, `heuristic`, `hybrid`]).default(`llm`),
  schema: z.record(z.unknown()).default({}),
  llm: z
    .object({
      provider: z.string().default(`google`),
      modelId: z.string().default(`gemini-3.5-flash`),
      temperature: z.number().min(0).max(2).default(0.2),
      maxOutputTokens: z.number().int().min(64).max(32768).default(2048),
    })
    .optional(),
});

export type KgNodeTypeGeneration = z.infer<typeof kgNodeTypeGenerationSchema>;

export const kgPiiMaskingSchema = z.object({
  enabled: z.boolean().default(true),
  deidTokenStrategy: z.enum([`uuid`]).default(`uuid`),
  reidTokenStrategy: z.enum([`uuid`]).default(`uuid`),
  keepStableEntityUuid: z.boolean().default(true),
  mappingTableRef: z.string().default(`AskbIngestTransformPiiMapping`),
});

export type KgPiiMaskingConfig = z.infer<typeof kgPiiMaskingSchema>;

export const kgRegionPolicySchema = z.object({
  /** One region per source document in Phase 1. */
  perDocumentRegion: z.boolean().default(true),
  regionNodeType: z.string().default(`knowledge_region`),
  membershipEdgeType: z.string().default(`membership_of`),
  regionalSummaryNodeType: z.string().default(`community_summary`),
  regionalSummary: z
    .object({
      enabled: z.boolean().default(true),
      extractor: z.enum([`llm`, `heuristic`, `hybrid`]).default(`llm`),
      provider: z.string().default(`google`),
      modelId: z.string().default(`gemini-3.5-flash`),
      temperature: z.number().min(0).max(2).default(0.2),
      maxOutputTokens: z.number().int().min(128).max(32768).default(2048),
      refreshPolicy: z
        .enum([`on_ingest_or_daily`, `on_ingest`, `daily`])
        .default(`on_ingest_or_daily`),
    })
    .default({}),
});

export const kgLinkInferencePolicySchema = z.object({
  sequentialChunkLinks: z.boolean().default(true),
  sequentialEdgeType: z.string().default(`next_chunk`),
});

export const knowledgeGraphSchemaConfigSchema = z.object({
  version: z.string().min(1),
  orgSpaceName: z.string().min(1).default(`knowledge:org`),
  tagRules: z.array(kgTagRuleSchema).default([]),
  ner: kgNerConfigSchema.default({}),
  relationshipExtraction: kgRelationshipExtractionSchema.default({}),
  derivations: z.array(kgDerivationStepSchema).default([]),
  nodeTypeGeneration: z.array(kgNodeTypeGenerationSchema).default([]),
  piiMasking: kgPiiMaskingSchema.default({}),
  regions: kgRegionPolicySchema.default({}),
  linkInference: kgLinkInferencePolicySchema.default({}),
});

export type KnowledgeGraphSchemaConfig = z.infer<
  typeof knowledgeGraphSchemaConfigSchema
>;

const DEFAULT_TAG_RULES: KgTagRule[] = [
  {
    documentClass: `pdf`,
    applyTags: [`topic:document`, `format:pdf`],
    applyChunkTags: [`topic:document`],
  },
  {
    documentClass: `docx`,
    applyTags: [`topic:document`, `format:office`],
    applyChunkTags: [`topic:document`],
  },
  {
    documentClass: `html`,
    applyTags: [`topic:web`, `format:html`],
    applyChunkTags: [`topic:web`],
  },
  {
    documentClass: `markdown`,
    applyTags: [`topic:document`, `format:markdown`],
    applyChunkTags: [`topic:document`],
  },
  {
    documentClass: `text`,
    applyTags: [`topic:document`, `format:text`],
    applyChunkTags: [`topic:document`],
  },
];

export const DEFAULT_KNOWLEDGE_GRAPH_SCHEMA: KnowledgeGraphSchemaConfig =
  knowledgeGraphSchemaConfigSchema.parse({
    version: `kg-p1-2026.05`,
    orgSpaceName: `knowledge:org`,
    tagRules: DEFAULT_TAG_RULES,
    derivations: [
      {
        id: `derive-summary`,
        trigger: `onDocumentIngest`,
        outputNodeType: `summary`,
        inputNodeTypes: [`source_chunk`],
        links: [{ type: `derived_from`, toNodeType: `source_chunk` }],
        executor: {
          executorType: `llm`,
          model: {
            provider: `google`,
            modelId: `gemini-3.5-flash`,
            temperature: 0.2,
          },
          maxOutputTokens: 2048,
        },
      },
      {
        id: `derive-fact`,
        trigger: `onDocumentIngest`,
        outputNodeType: `fact`,
        inputNodeTypes: [`source_chunk`],
        links: [{ type: `derived_from`, toNodeType: `source_chunk` }],
        executor: {
          executorType: `llm`,
          model: {
            provider: `google`,
            modelId: `gemini-3.5-flash`,
            temperature: 0.1,
          },
          maxOutputTokens: 2048,
        },
      },
      {
        id: `derive-insight`,
        trigger: `onDocumentIngest`,
        outputNodeType: `insight`,
        inputNodeTypes: [`source_document`, `source_chunk`],
        links: [{ type: `derived_from`, toNodeType: `source_document` }],
        executor: {
          executorType: `llm`,
          model: {
            provider: `google`,
            modelId: `gemini-3.5-flash`,
            temperature: 0.3,
          },
          maxOutputTokens: 2048,
        },
      },
      {
        id: `derive-regional-summary`,
        trigger: `onDocumentIngest`,
        outputNodeType: `community_summary`,
        inputNodeTypes: [`source_document`, `source_chunk`, `entity`],
        links: [{ type: `summarizes_region`, toNodeType: `knowledge_region` }],
        executor: {
          executorType: `llm`,
          model: {
            provider: `google`,
            modelId: `gemini-3.5-flash`,
            temperature: 0.2,
          },
          maxOutputTokens: 4096,
        },
      },
    ],
    nodeTypeGeneration: [
      {
        nodeType: `entity`,
        sourceNodeTypes: [`source_chunk`],
        extractionMode: `llm`,
        schema: {
          requiredFields: [`canonicalName`, `entityType`],
          optionalFields: [`aliases`, `externalIds`],
        },
      },
      {
        nodeType: `relationship`,
        sourceNodeTypes: [`source_chunk`, `entity`],
        extractionMode: `llm`,
        schema: {
          requiredFields: [`predicate`, `fromNodeId`, `toNodeId`, `confidence`],
        },
      },
    ],
  });

/**
 * Resolves tag rules for a document class (falls back to generic tags).
 */
export function resolveTagRulesForDocumentClass(
  schema: KnowledgeGraphSchemaConfig,
  documentClass: string,
): { documentTags: string[]; chunkTags: string[] } {
  const match = schema.tagRules.find(
    (r) => r.documentClass === documentClass,
  );
  if (match) {
    return {
      documentTags: [...match.applyTags],
      chunkTags: [...match.applyChunkTags],
    };
  }
  return {
    documentTags: [`topic:unknown`, `class:${documentClass}`],
    chunkTags: [`topic:unknown`],
  };
}
