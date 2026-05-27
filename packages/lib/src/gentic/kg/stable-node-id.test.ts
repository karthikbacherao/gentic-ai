import { describe, expect, it } from 'vitest';
import { stableKnowledgeId } from './stable-node-id';

describe('stableKnowledgeId', () => {
  it('is deterministic for the same inputs', () => {
    const a = stableKnowledgeId('tenant-a', 'source_chunk', 'chunk-1');
    const b = stableKnowledgeId('tenant-a', 'source_chunk', 'chunk-1');
    expect(a).toBe(b);
    expect(a).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('differs across tenants', () => {
    const a = stableKnowledgeId('t1', 'source_chunk', 'c1');
    const b = stableKnowledgeId('t2', 'source_chunk', 'c1');
    expect(a).not.toBe(b);
  });
});
