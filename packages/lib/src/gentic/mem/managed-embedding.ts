import { createHash } from 'node:crypto';

// Phase 1 deterministic embedding:
// - No external ML/embedding service calls.
// - Stable across processes so stored vectors can be used for semantic retrieval.
// - Small dims so we can keep vectors in JSON + Redis without heavy payloads.
export const EMBEDDING_DIMS = 16 as const;

export function embedTextToVector(text: string, dims: number = EMBEDDING_DIMS): number[] {
  const t = (text ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  const tokens = t.match(/[a-z0-9]+/g) ?? [];
  if (tokens.length === 0) return Array.from({ length: dims }, () => 0);

  const vec = Array.from({ length: dims }, () => 0);

  for (const tok of tokens) {
    const h = createHash('sha256').update(tok).digest();
    // Use 4 bytes as PRNG seed.
    let seed = (h.readUInt32BE(0) >>> 0) || 1;
    // Small weight: longer tokens contribute slightly more.
    const w = 1 + Math.min(2, tok.length / 10);

    // Deterministic pseudo-random contributions per dimension.
    for (let i = 0; i < dims; i++) {
      // LCG: Numerical Recipes constants.
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r01 = seed / 0xffffffff; // [0,1]
      const v = r01 * 2 - 1; // [-1,1]
      vec[i] += w * v;
    }
  }

  // Normalize to unit-ish length (helps cosine similarity stability).
  const norm = Math.sqrt(vec.reduce((acc, x) => acc + x * x, 0)) || 1;
  const out = vec.map((x) => x / norm);

  // Clamp for JSON safety and to keep values bounded.
  return out.map((x) => Math.max(-1, Math.min(1, x)));
}

/**
 * Vector bucket tag used as a Phase 1 "ANN/vector index" proxy.
 * We compute a small signature from the embedding sign bits and store it as a tag.
 */
export function embeddingBucketTagFromVector(embedding: number[], bucketCount: number = 64): string {
  if (!Array.isArray(embedding) || embedding.length < 6) return 'vec:lsh:0';
  const bits = [];
  for (let i = 0; i < 6; i++) {
    bits.push(embedding[i]! >= 0 ? 1 : 0);
  }
  // 6 bits => 0..63
  let bucket = 0;
  for (let i = 0; i < bits.length; i++) bucket = (bucket << 1) | bits[i]!;
  bucket = bucket % bucketCount;
  return `vec:lsh:${bucket}`;
}

/**
 * Returns nearby probe tags around the primary bucket for better ANN recall.
 * Example probeCount=3 => [b, b-1, b+1] (wrapped).
 */
export function embeddingBucketProbeTagsFromVector(
  embedding: number[],
  probeCount: number = 3,
  bucketCount: number = 64,
): string[] {
  const primaryTag = embeddingBucketTagFromVector(embedding, bucketCount);
  const primary = Number.parseInt(primaryTag.split(':').pop() ?? '0', 10) || 0;
  const count = Math.max(1, Math.min(9, probeCount));
  const out = new Set<string>();
  out.add(primaryTag);

  let radius = 1;
  while (out.size < count) {
    const left = (primary - radius + bucketCount) % bucketCount;
    out.add(`vec:lsh:${left}`);
    if (out.size >= count) break;
    const right = (primary + radius) % bucketCount;
    out.add(`vec:lsh:${right}`);
    radius += 1;
  }
  return [...out];
}

export function embeddingBucketTagFromText(text: string, bucketCount: number = 64): string {
  const emb = embedTextToVector(text);
  return embeddingBucketTagFromVector(emb, bucketCount);
}

