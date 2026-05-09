import { describe, expect, it } from 'vitest';
import {
  embedTextToVector,
  embeddingBucketProbeTagsFromVector,
  embeddingBucketTagFromText,
} from './managed-embedding';

describe('managed-embedding', () => {
  it('is deterministic for the same input', () => {
    const a = embedTextToVector('Hello world');
    const b = embedTextToVector('Hello world');
    expect(a).toEqual(b);
  });

  it('produces bounded embeddings', () => {
    const v = embedTextToVector('Some text for embeddings');
    expect(v.length).toBeGreaterThanOrEqual(2);
    expect(v.every((x) => x >= -1 && x <= 1)).toBe(true);
  });

  it('bucket tags are deterministic', () => {
    const t1 = embeddingBucketTagFromText('Neural search with embeddings');
    const t2 = embeddingBucketTagFromText('Neural search with embeddings');
    expect(t1).toBe(t2);
    expect(t1.startsWith('vec:lsh:')).toBe(true);
  });

  it('probe tags include primary and neighbors', () => {
    const emb = embedTextToVector('semantic planner probes');
    const probes = embeddingBucketProbeTagsFromVector(emb, 3);
    expect(probes.length).toBe(3);
    expect(new Set(probes).size).toBe(3);
    expect(probes.some((t) => t.startsWith('vec:lsh:'))).toBe(true);
  });
});

