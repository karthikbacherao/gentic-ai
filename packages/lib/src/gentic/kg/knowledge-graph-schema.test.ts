import { describe, expect, it } from 'vitest';
import { resolveTagRulesForDocumentClass } from './knowledge-graph-schema';
import { DEFAULT_KNOWLEDGE_GRAPH_SCHEMA } from './knowledge-graph-schema';

describe('resolveTagRulesForDocumentClass', () => {
  it('returns pdf tags for pdf class', () => {
    const rules = resolveTagRulesForDocumentClass(
      DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
      'pdf',
    );
    expect(rules.documentTags).toContain('format:pdf');
  });

  it('falls back for unknown classes', () => {
    const rules = resolveTagRulesForDocumentClass(
      DEFAULT_KNOWLEDGE_GRAPH_SCHEMA,
      'unknown_type',
    );
    expect(rules.documentTags).toContain('topic:unknown');
  });
});
