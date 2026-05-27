import type {
  KnowledgeNode,
} from './schema';
import { knowledgeNodePolicySchema, knowledgeNodeSourceSchema } from './schema';

type KnowledgeNodePolicySchema = KnowledgeNode['policy'];
type KnowledgeNodeScoresSchema = KnowledgeNode['scores'];
type KnowledgeNodeSourceSchema = KnowledgeNode['source'];

export const DEFAULT_KG_SCORES: KnowledgeNodeScoresSchema = {
  relevanceBase: 0.5,
  recency: 1,
  reinforcement: 0,
  suppression: 0,
  quality: 0.7,
};

export const DEFAULT_KG_POLICY: KnowledgeNodePolicySchema = {
  piiClass: `none`,
  retentionClass: `standard`,
  accessTier: `org`,
};

export function defaultKgSource(
  partial?: Partial<KnowledgeNodeSourceSchema>,
): KnowledgeNodeSourceSchema {
  return knowledgeNodeSourceSchema.parse({
    type: partial?.type ?? `ingest`,
    refId: partial?.refId,
    provenance: partial?.provenance ?? [],
  });
}

export function defaultKgScores(): KnowledgeNodeScoresSchema {
  return { ...DEFAULT_KG_SCORES };
}

export function defaultKgPolicy(
  partial?: Partial<KnowledgeNodePolicySchema>,
): KnowledgeNodePolicySchema {
  return knowledgeNodePolicySchema.parse({
    ...DEFAULT_KG_POLICY,
    ...partial,
  });
}
