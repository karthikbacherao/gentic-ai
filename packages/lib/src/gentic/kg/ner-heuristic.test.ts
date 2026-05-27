import { describe, expect, it } from 'vitest';
import { extractHeuristicEntities } from './ner-heuristic';
import { DEFAULT_KNOWLEDGE_GRAPH_SCHEMA } from './knowledge-graph-schema';

describe('extractHeuristicEntities', () => {
  it('extracts email and capitalized org phrases', () => {
    const text =
      'Contact support@acme.com about Acme Health Plan enrollment.';
    const entities = extractHeuristicEntities(
      text,
      DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.ner,
    );
    const types = entities.map((e) => e.entityType);
    expect(types).toContain('EMAIL');
    expect(types).toContain('ORG');
  });
});
