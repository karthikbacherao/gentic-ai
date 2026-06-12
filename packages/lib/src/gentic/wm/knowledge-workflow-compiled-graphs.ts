import type { CompiledWorkflowGraph } from './compile-workflow-llm';
import {
  KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_PROJECT_STEP_ID,
  KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY,
  KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_IDS,
  KNOWLEDGE_INGEST_FILE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_FILE_STEP_IDS,
  KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY,
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY,
  KNOWLEDGE_POST_LINK_INFERENCE_STEP_ID,
  KNOWLEDGE_POST_NER_RE_DEFINITION_KEY,
  KNOWLEDGE_POST_NER_RE_STEP_ID,
  KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY,
  KNOWLEDGE_POST_QUALITY_GATE_STEP_ID,
  KNOWLEDGE_POST_REGIONS_DEFINITION_KEY,
  KNOWLEDGE_POST_REGIONS_STEP_ID,
  KNOWLEDGE_POST_TAG_DEFINITION_KEY,
  KNOWLEDGE_POST_TAG_STEP_ID,
  type KnowledgeWmDefinitionKey,
  WM_KNOWLEDGE_INGEST_AGENT_ID,
} from './knowledge-workflow-constants';
import { KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH } from './knowledge-site-crawl-compiled-graph';

type StepSpec = {
  stepId: string;
  title: string;
  agentId: string;
  instructions: string;
};

function sequentialKnowledgeGraph(
  compilerVersion: string,
  steps: StepSpec[],
): CompiledWorkflowGraph {
  return {
    schemaVersion: 1,
    compilerVersion,
    inputFormat: 'markdown',
    policySnapshot: {},
    inputSchema: { kind: 'text' },
    outputSchema: { kind: 'text' },
    steps: steps.map((step, order) => ({
      stepId: step.stepId,
      order,
      kind: 'sequential' as const,
      title: step.title,
      agentId: step.agentId,
      task: {
        details: {},
        instructions: step.instructions,
      },
    })),
  };
}

const INGEST_AGENT = WM_KNOWLEDGE_INGEST_AGENT_ID;
const WEB_FETCH_AGENT = 'askable.web_fetch';

const KNOWLEDGE_INGEST_FILE_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-ingest-file-v1',
  [
    {
      stepId: KNOWLEDGE_INGEST_FILE_STEP_IDS[0],
      title: 'Extract',
      agentId: INGEST_AGENT,
      instructions: 'Run I5 extract for the ingest job in inputPayloadJson.',
    },
    {
      stepId: KNOWLEDGE_INGEST_FILE_STEP_IDS[1],
      title: 'Transform',
      agentId: INGEST_AGENT,
      instructions: 'Run I6 privacy transform for the job.',
    },
    {
      stepId: KNOWLEDGE_INGEST_FILE_STEP_IDS[2],
      title: 'Load',
      agentId: INGEST_AGENT,
      instructions: 'Run I7 chunk + embed load for the job.',
    },
    {
      stepId: KNOWLEDGE_INGEST_FILE_STEP_IDS[3],
      title: 'Handoff',
      agentId: INGEST_AGENT,
      instructions: 'Run I8 corpus handoff and enqueue post-ingest graph workflows.',
    },
  ],
);

const KNOWLEDGE_INGEST_PAGE_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-ingest-page-v1',
  [
    {
      stepId: 'scrape',
      title: 'Scrape',
      agentId: WEB_FETCH_AGENT,
      instructions: 'Scrape page URL and store ingest artifact.',
    },
    {
      stepId: 'extract',
      title: 'Extract',
      agentId: INGEST_AGENT,
      instructions: 'Run extract for a single crawled page job.',
    },
    {
      stepId: 'transform',
      title: 'Transform',
      agentId: INGEST_AGENT,
      instructions: 'Run transform for the page job.',
    },
    {
      stepId: 'load',
      title: 'Load',
      agentId: INGEST_AGENT,
      instructions: 'Run load for the page job.',
    },
    {
      stepId: 'handoff',
      title: 'Handoff',
      agentId: INGEST_AGENT,
      instructions: 'Run handoff for the page job.',
    },
  ],
);

const KNOWLEDGE_GRAPH_PROJECT_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-graph-project-v1',
  [
    {
      stepId: KNOWLEDGE_GRAPH_PROJECT_STEP_ID,
      title: 'Graph Project',
      agentId: INGEST_AGENT,
      instructions:
        'Project source_document / source_chunk rows into the Redis KnowledgeGraph (G2).',
    },
  ],
);

const KNOWLEDGE_POST_TAG_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-post-tag-v1',
  [
    {
      stepId: KNOWLEDGE_POST_TAG_STEP_ID,
      title: 'Tag',
      agentId: INGEST_AGENT,
      instructions: 'Apply documentClass tag rules to projected graph nodes (K1).',
    },
  ],
);

const KNOWLEDGE_POST_NER_RE_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-post-ner-re-v1',
  [
    {
      stepId: KNOWLEDGE_POST_NER_RE_STEP_ID,
      title: 'NER/RE',
      agentId: INGEST_AGENT,
      instructions: 'Run heuristic NER/RE and mint entity nodes (K2).',
    },
  ],
);

const KNOWLEDGE_POST_REGIONS_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-post-regions-v1',
  [
    {
      stepId: KNOWLEDGE_POST_REGIONS_STEP_ID,
      title: 'Regions',
      agentId: INGEST_AGENT,
      instructions: 'Assign per-document knowledge region membership (K3).',
    },
  ],
);

const KNOWLEDGE_POST_LINK_INFERENCE_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-post-link-inference-v1',
  [
    {
      stepId: KNOWLEDGE_POST_LINK_INFERENCE_STEP_ID,
      title: 'Link Inference',
      agentId: INGEST_AGENT,
      instructions: 'Link adjacent source chunks with next_chunk edges (K4).',
    },
  ],
);

const KNOWLEDGE_POST_QUALITY_GATE_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-post-quality-gate-v1',
  [
    {
      stepId: KNOWLEDGE_POST_QUALITY_GATE_STEP_ID,
      title: 'Quality Gate',
      agentId: INGEST_AGENT,
      instructions: 'Run per-document quality gates (K5) and refresh publication manifest metrics.',
    },
  ],
);

const KNOWLEDGE_GRAPH_RECONSTRUCT_COMPILED_GRAPH = sequentialKnowledgeGraph(
  'knowledge-source-pinned-graph-reconstruct-v1',
  [
    {
      stepId: KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_IDS[0],
      title: 'Clear Graph',
      agentId: INGEST_AGENT,
      instructions: 'Delete tenant Redis knowledge graph keys.',
    },
    {
      stepId: KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_IDS[1],
      title: 'Rebuild Documents',
      agentId: INGEST_AGENT,
      instructions: 'Replay graph-project + post-ingest processors for each source document.',
    },
    {
      stepId: KNOWLEDGE_GRAPH_RECONSTRUCT_STEP_IDS[2],
      title: 'Verify Graph',
      agentId: INGEST_AGENT,
      instructions: 'Compare node/edge counts and sample edges to corpus expectations (G3).',
    },
  ],
);

/** Pre-compiled SYSTEM knowledge workflow graphs (no LLM compile at tenant registration). */
export const KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY: Record<KnowledgeWmDefinitionKey, CompiledWorkflowGraph> = {
  [KNOWLEDGE_INGEST_FILE_DEFINITION_KEY]: KNOWLEDGE_INGEST_FILE_COMPILED_GRAPH,
  [KNOWLEDGE_INGEST_PAGE_DEFINITION_KEY]: KNOWLEDGE_INGEST_PAGE_COMPILED_GRAPH,
  [KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY]: KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH,
  [KNOWLEDGE_GRAPH_PROJECT_DEFINITION_KEY]: KNOWLEDGE_GRAPH_PROJECT_COMPILED_GRAPH,
  [KNOWLEDGE_POST_TAG_DEFINITION_KEY]: KNOWLEDGE_POST_TAG_COMPILED_GRAPH,
  [KNOWLEDGE_POST_NER_RE_DEFINITION_KEY]: KNOWLEDGE_POST_NER_RE_COMPILED_GRAPH,
  [KNOWLEDGE_POST_REGIONS_DEFINITION_KEY]: KNOWLEDGE_POST_REGIONS_COMPILED_GRAPH,
  [KNOWLEDGE_POST_LINK_INFERENCE_DEFINITION_KEY]: KNOWLEDGE_POST_LINK_INFERENCE_COMPILED_GRAPH,
  [KNOWLEDGE_POST_QUALITY_GATE_DEFINITION_KEY]: KNOWLEDGE_POST_QUALITY_GATE_COMPILED_GRAPH,
  [KNOWLEDGE_GRAPH_RECONSTRUCT_DEFINITION_KEY]: KNOWLEDGE_GRAPH_RECONSTRUCT_COMPILED_GRAPH,
};
