import { describe, expect, it } from 'vitest';
import { compiledWorkflowGraphSchema } from './compile-workflow-llm';
import { KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH } from './knowledge-site-crawl-compiled-graph';

describe('KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH', () => {
  it('parses and uses sequential fan_out_pages', () => {
    const graph = compiledWorkflowGraphSchema.parse(KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH);
    expect(graph.steps).toHaveLength(2);
    expect(graph.steps[0]?.kind).toBe('sequential');
    expect(graph.steps[1]?.stepId).toBe('fan_out_pages');
    expect(graph.steps[1]?.kind).toBe('sequential');
    expect(graph.steps[1]?.parallelMap).toBeUndefined();
  });
});
