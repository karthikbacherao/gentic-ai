import {
  KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY,
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY,
  KNOWLEDGE_POST_NER_RE_DEFINITION_KEY,
  KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY,
  KNOWLEDGE_POST_REGIONS_DEFINITION_KEY,
  KNOWLEDGE_POST_TAG_DEFINITION_KEY,
} from './knowledge-workflow-constants';

/** Markdown compiled by WM into sequential steps (I4b). */
export const KNOWLEDGE_WM_MARKDOWN_BY_KEY: Record<string, string> = {
  [KNOWLEDGE_INGEST_FILE_DEFINITION_KEY]: `# ${KNOWLEDGE_INGEST_FILE_DEFINITION_KEY}

1. **extract** — Run I5 extract for the ingest job in \`inputPayloadJson\`.
2. **transform** — Run I6 privacy transform for the job.
3. **load** — Run I7 chunk + embed load for the job.
4. **handoff** — Run I8 corpus handoff and enqueue post-ingest graph workflows.
`,

  [KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY]: `# ${KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY}

1. **scrape** — Scrape page URL and store ingest artifact.
2. **extract** — Run extract for a single crawled page job.
3. **transform** — Run transform for the page job.
4. **load** — Run load for the page job.
5. **handoff** — Run handoff for the page job.
`,

  [KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY]: `# ${KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY}

1. **discover_pages** — Discover URLs (BASIC / SITEMAP / FULL_SITE) and persist checkpoint.
2. **fan_out_pages** — Coordinator step: create one child page job per URL and start each \`knowledge.ingest.page\` workflow (child workflows run concurrently; this step completes once all are enqueued).
`,

  [KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY]: `# ${KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY}

1. **graph_project** — Project \`source_document\` / \`source_chunk\` rows into the Redis KnowledgeGraph (G2).
`,

  [KNOWLEDGE_POST_TAG_DEFINITION_KEY]: `# ${KNOWLEDGE_POST_TAG_DEFINITION_KEY}

1. **tag** — Apply documentClass tag rules to projected graph nodes (K1).
`,

  [KNOWLEDGE_POST_NER_RE_DEFINITION_KEY]: `# ${KNOWLEDGE_POST_NER_RE_DEFINITION_KEY}

1. **ner_re** — Run heuristic NER/RE and mint entity nodes (K2).
`,

  [KNOWLEDGE_POST_REGIONS_DEFINITION_KEY]: `# ${KNOWLEDGE_POST_REGIONS_DEFINITION_KEY}

1. **regions** — Assign per-document knowledge region membership (K3).
`,

  [KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY]: `# ${KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY}

1. **link_inference** — Link adjacent source chunks with \`next_chunk\` edges (K4).
`,

  [KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY]: `# ${KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY}

1. **evaluate** — Run per-document quality gates (K5) and refresh publication manifest metrics.
`,

  [KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY]: `# ${KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY}

1. **clear_graph** — Delete tenant Redis knowledge graph keys.
2. **rebuild_documents** — Replay graph-project + post-ingest processors for each source document.
3. **verify_graph** — Compare node/edge counts and sample edges to corpus expectations (G3).
`,
};
