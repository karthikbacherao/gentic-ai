/**
 * Phase 1 knowledge ingest / graph WM definition keys (I4b).
 */

export const WM_KNOWLEDGE_INGEST_AGENT_ID = `askable.knowledge.ingest` as const;

export const KNOWLEDGE_INGEST_FILE_DEFINITION_KEY = `knowledge.ingest.file` as const;
export const KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY = `knowledge.ingest.page` as const;
export const KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY =
  `knowledge.ingest.site.crawl` as const;

export const KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY =
  `knowledge.graph.project` as const;
export const KNOWLEDGE_POST_TAG_DEFINITION_KEY = `knowledge.post.tag` as const;
export const KNOWLEDGE_POST_NER_RE_DEFINITION_KEY = `knowledge.post.ner_re` as const;
export const KNOWLEDGE_POST_REGIONS_DEFINITION_KEY =
  `knowledge.post.regions` as const;
export const KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY =
  `knowledge.post.link_inference` as const;
export const KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY =
  `knowledge.post.quality_gate` as const;
export const KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY =
  `knowledge.graph.reconstruct` as const;

export const KNOWLEDGE_WM_DEFINITION_VERSION = `v1` as const;

/** Site crawl uses a pinned sequential graph (v2); LLM compile must not emit parallelMap for fan_out. */
export const KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_VERSION = `v2` as const;

export const KNOWLEDGE_INGEST_FILE_STEP_IDS = [
  `extract`,
  `transform`,
  `load`,
  `handoff`,
] as const;

export const KNOWLEDGE_GRAPH_PROJECT_STEP_ID = `graph_project` as const;
export const KNOWLEDGE_POST_TAG_STEP_ID = `tag` as const;
export const KNOWLEDGE_POST_NER_RE_STEP_ID = `ner_re` as const;
export const KNOWLEDGE_POST_REGIONS_STEP_ID = `regions` as const;
export const KNOWLEDGE_POST_LINK_INFERENCE_STEP_ID = `link_inference` as const;
export const KNOWLEDGE_POST_QUALITY_GATE_STEP_ID = `evaluate` as const;
export const KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_IDS = [
  `clear_graph`,
  `rebuild_documents`,
  `verify_graph`,
] as const;
export const KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_ID = `reconstruct` as const;

export const KNOWLEDGE_WM_DEFINITION_KEYS = [
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
  KNOWLEDGE_POST_TAG_DEFINITION_KEY,
  KNOWLEDGE_POST_NER_RE_DEFINITION_KEY,
  KNOWLEDGE_POST_REGIONS_DEFINITION_KEY,
  KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY,
  KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY,
] as const;

export type KnowledgeWmDefinitionKey = (typeof KNOWLEDGE_WM_DEFINITION_KEYS)[number];
