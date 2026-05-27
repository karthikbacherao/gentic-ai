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
  entityTypes: z.array(z.string().min(1)).default([
    `ORG`,
    `PRODUCT`,
    `EMAIL`,
  ]),
  minTokenLength: z.number().int().min(2).default(3),
  maxEntitiesPerChunk: z.number().int().min(1).max(40).default(12),
});

export type KgNerConfig = z.infer<typeof kgNerConfigSchema>;

export const kgRegionPolicySchema = z.object({
  /** One region per source document in Phase 1. */
  perDocumentRegion: z.boolean().default(true),
  regionNodeType: z.string().default(`knowledge_region`),
  membershipEdgeType: z.string().default(`membership_of`),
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
