import type { CompiledWorkflowGraph } from './compile-workflow-llm';
import {
  KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY,
  WM_KNOWLEDGE_INGEST_AGENT_ID,
} from './knowledge-workflow-constants';

/**
 * Pinned site-crawl graph: both steps are **sequential**.
 * Parallelism is via child `knowledge.ingest.page` instances, not WM `parallelMap` shards.
 */
export const KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH: CompiledWorkflowGraph = {
  schemaVersion: 1,
  compilerVersion: 'knowledge-source-pinned-site-crawl-v2',
  inputFormat: 'markdown',
  policySnapshot: {},
  inputSchema: { kind: 'text' },
  outputSchema: { kind: 'text' },
  steps: [
    {
      stepId: 'discover_pages',
      order: 0,
      kind: 'sequential',
      title: 'Discover Pages',
      agentId: 'askable.web_fetch',
      task: {
        details: {},
        instructions:
          'Discover URLs from the target site using BASIC, SITEMAP, or FULL_SITE discovery methods and persist a checkpoint for the found pages.',
      },
    },
    {
      stepId: 'fan_out_pages',
      order: 1,
      kind: 'sequential',
      title: 'Fan Out Pages',
      agentId: WM_KNOWLEDGE_INGEST_AGENT_ID,
      task: {
        details: {},
        instructions:
          'Create one child page ingest job per discovered URL and start a knowledge.ingest.page workflow for each (coordinator step; child workflows run in parallel).',
      },
    },
  ],
};

export const KNOWLEDGE_SITE_CRAWL_DEFINITION_KEY = KNOWLEDGE_INGEST_SITE_CRAWL_DEFINITION_KEY;
