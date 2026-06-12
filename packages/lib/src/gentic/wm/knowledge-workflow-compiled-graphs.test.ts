import { describe, expect, it } from 'vitest';
import { compiledWorkflowGraphSchema } from './compile-workflow-llm';
import { KNOWLEDGE_WM_DEFINITION_KEYS } from './knowledge-workflow-constants';
import { KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY } from './knowledge-workflow-compiled-graphs';

describe('KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY', () => {
  it('includes a valid compiled graph for every knowledge WM definition key', () => {
    for (const key of KNOWLEDGE_WM_DEFINITION_KEYS) {
      const graph = KNOWLEDGE_WM_COMPILED_GRAPH_BY_KEY[key];
      expect(graph, key).toBeDefined();
      expect(() => compiledWorkflowGraphSchema.parse(graph)).not.toThrow();
    }
  });
});
