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

  it('defaults NER/RE extractors to llm', () => {
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.ner.extractor).toBe('llm');
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.relationshipExtraction.extractor).toBe(
      'llm',
    );
  });

  it('includes PERSON in default NER entity types', () => {
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.ner.entityTypes).toContain('PERSON');
  });

  it('defines derivation steps with executor config', () => {
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.derivations.length).toBeGreaterThan(0);
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.derivations[0]?.executor.executorType).toBe(
      'llm',
    );
  });

  it('uses uuid strategy for deid and reid', () => {
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.piiMasking.deidTokenStrategy).toBe(
      'uuid',
    );
    expect(DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.piiMasking.reidTokenStrategy).toBe(
      'uuid',
    );
  });
});
