/**
 * Phase 1 publication quality gates (K5).
 * Metrics-only in P1; blocks KaaS publication when any gate fails.
 */

/** Processors that must complete before a document is publication-ready. */
export const KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS = [
  `graph-project`,
  `tag`,
  `ner-re`,
  `regions`,
  `link-inference`,
] as const;

export type KnowledgePublicationRequiredProcessor =
  (typeof KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS)[number];

export type QualityGateId =
  | `processors_complete`
  | `min_chunks`
  | `collection_non_empty`;

export type QualityGateCheck = {
  gateId: QualityGateId;
  passed: boolean;
  message: string;
  metrics?: Record<string, number | string | boolean | null>;
};

export type DocumentQualityGateResult = {
  sourceDocumentId: string;
  passed: boolean;
  checks: QualityGateCheck[];
};

export type CollectionQualityGateResult = {
  passed: boolean;
  checks: QualityGateCheck[];
  documents: DocumentQualityGateResult[];
  metrics: {
    sourceDocumentCount: number;
    documentsPassing: number;
    documentsFailing: number;
  };
};
