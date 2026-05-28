import { describe, expect, it } from 'vitest';
import { KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS } from './quality-gate-policy';

describe('quality-gate-policy', () => {
  it('requires graph-project through link-inference before publication', () => {
    expect(KNOWLEDGE_PUBLICATION_REQUIRED_PROCESSORS).toEqual([
      'graph-project',
      'tag',
      'ner-re',
      'regions',
      'link-inference',
    ]);
  });
});
