/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module managed-embedding
 *
 * Phase 1 deterministic text embedding utilities for the in-process memory
 * store.
 *
 * Goals:
 *
 * - No external ML/embedding service calls; everything is local CPU work.
 * - Stable across processes so vectors stored in JSON/Redis can later be
 *   reused for semantic retrieval without re-embedding.
 * - Small dimensionality (default 16) so vectors stay cheap to serialize
 *   and store.
 * - Provides a lightweight "ANN/vector index" proxy via sign-bit LSH
 *   buckets, exposed as Redis-friendly tags (e.g. `vec:lsh:42`).
 */

import { createHash } from 'node:crypto';

/** Default embedding dimensionality. */
export const EMBEDDING_DIMS = 16 as const;

/** Default LSH bucket-space size used for sign-bit signatures. */
const DEFAULT_BUCKET_COUNT = 64;

/** Default number of nearby probe buckets returned for ANN-style recall. */
const DEFAULT_PROBE_COUNT = 3;

/** Probe count is clamped to this range to bound per-query fan-out. */
const MIN_PROBE_COUNT = 1;
const MAX_PROBE_COUNT = 9;

/** Number of high-order sign bits of the embedding consumed by the LSH tag. */
const LSH_SIGN_BITS = 6;

/** Minimum embedding length required to compute a meaningful LSH tag. */
const MIN_EMBEDDING_LENGTH_FOR_LSH = LSH_SIGN_BITS;

/** Tag prefix used for Redis storage of LSH bucket signatures. */
const LSH_TAG_PREFIX = `vec:lsh:`;

/** Fallback LSH tag for embeddings that cannot be hashed (too short/empty). */
const LSH_TAG_FALLBACK = `${LSH_TAG_PREFIX}0`;

/**
 * LCG (linear congruential generator) constants from "Numerical Recipes".
 * Used to expand each token's SHA-256 seed into per-dimension contributions
 * without pulling in a full PRNG dependency.
 */
const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const LCG_DIVISOR = 0xffffffff;

/** Per-token weight cap so very long tokens do not dominate the vector. */
const MAX_TOKEN_LENGTH_WEIGHT = 2;
const TOKEN_LENGTH_WEIGHT_DIVISOR = 10;

/** Hash algorithm used to derive each token's deterministic seed. */
const TOKEN_HASH_ALGO = `sha256`;

/** Empty-string sentinel used when normalizing nullish input. */
const EMPTY_TEXT = ``;

/** Whitespace replacement used during normalization. */
const SINGLE_SPACE = ` `;

/** Regex used to split text into lowercase alphanumeric tokens. */
const TOKEN_REGEX = /[a-z0-9]+/g;

/** Whitespace regex used to normalize input prior to tokenization. */
const WHITESPACE_REGEX = /\s+/g;

/**
 * Deterministic text embedding using SHA-256-seeded LCG expansion.
 *
 * @param text - Free-form input text. `null`/`undefined` are treated as empty.
 * @param dims - Embedding dimensionality. Defaults to {@link EMBEDDING_DIMS}.
 * @returns Unit-ish, clamped vector of length `dims` in the range `[-1, 1]`.
 *
 * Invariants:
 *
 * - Pure function: identical `(text, dims)` inputs always yield identical
 *   output (same process or across processes).
 * - Empty or whitespace-only input returns a zero vector of length `dims`.
 * - Output values are clamped to `[-1, 1]` for JSON safety even when
 *   normalization is degenerate (zero norm falls back to `1`).
 * - No I/O or external service calls; safe in any runtime context.
 */
export function embedTextToVector(
  text: string,
  dims: number = EMBEDDING_DIMS,
): number[] {

  // Normalize and tokenize the input. An empty token list short-circuits to
  // a zero vector so callers always get a stable, well-typed shape.
  const normalized = (text ?? EMPTY_TEXT)
    .toLowerCase()
    .replace(WHITESPACE_REGEX, SINGLE_SPACE)
    .trim();
  const tokens = normalized.match(TOKEN_REGEX) ?? [];

  if (tokens.length === 0) {
    return Array.from({ length: dims }, () => 0);
  }

  // Accumulate each token's deterministic per-dimension contributions.
  const vec = Array.from({ length: dims }, () => 0);

  for (const tok of tokens) {
    const seedBytes = createHash(TOKEN_HASH_ALGO).update(tok).digest();
    let seed = (seedBytes.readUInt32BE(0) >>> 0) || 1;
    const tokenWeight = 1 + Math.min(
      MAX_TOKEN_LENGTH_WEIGHT,
      tok.length / TOKEN_LENGTH_WEIGHT_DIVISOR,
    );

    for (let i = 0; i < dims; i++) {
      seed = (seed * LCG_MULTIPLIER + LCG_INCREMENT) >>> 0;
      const r01 = seed / LCG_DIVISOR;
      const v = r01 * 2 - 1;
      vec[i] += tokenWeight * v;
    }
  }

  // Normalize to (approximately) unit length so cosine similarity is stable
  // across short and long inputs. Clamp afterwards to guarantee JSON-safe
  // bounds even on degenerate norms.
  const norm = Math.sqrt(vec.reduce((acc, x) => acc + x * x, 0)) || 1;
  const normalizedVec = vec.map((x) => x / norm);

  return normalizedVec.map((x) => Math.max(-1, Math.min(1, x)));

}

/**
 * Computes the sign-bit LSH bucket tag for a precomputed embedding.
 *
 * @param embedding - Precomputed embedding vector.
 * @param bucketCount - Total bucket-space size (mod). Defaults to
 *   {@link DEFAULT_BUCKET_COUNT}.
 * @returns Redis-friendly tag string of the form `vec:lsh:<bucket>`.
 *
 * Invariants:
 *
 * - Returns {@link LSH_TAG_FALLBACK} when the embedding cannot supply enough
 *   sign bits (non-array or shorter than
 *   {@link MIN_EMBEDDING_LENGTH_FOR_LSH}).
 * - `bucketCount` is assumed positive; callers pass a configured space size.
 * - Pure function with no I/O or external dependencies.
 */
export function embeddingBucketTagFromVector(
  embedding: number[],
  bucketCount: number = DEFAULT_BUCKET_COUNT,
): string {

  if (!Array.isArray(embedding) ||
      embedding.length < MIN_EMBEDDING_LENGTH_FOR_LSH) {
    return LSH_TAG_FALLBACK;
  }

  // Pack the leading sign bits of the embedding into an integer signature,
  // then fold it into the configured bucket space.
  let bucket = 0;

  for (let i = 0; i < LSH_SIGN_BITS; i++) {
    const bit = embedding[i]! >= 0 ? 1 : 0;
    bucket = (bucket << 1) | bit;
  }

  bucket = bucket % bucketCount;

  return `${LSH_TAG_PREFIX}${bucket}`;

}

/**
 * Returns the primary LSH tag plus nearby probe tags for ANN-style recall.
 *
 * @param embedding - Precomputed embedding vector.
 * @param probeCount - Total tags to return (primary + neighbors). Clamped to
 *   `[MIN_PROBE_COUNT, MAX_PROBE_COUNT]`.
 * @param bucketCount - Total bucket-space size used for wrapping. Defaults to
 *   {@link DEFAULT_BUCKET_COUNT}.
 * @returns Ordered array of tag strings: primary tag first, then alternating
 *   left/right neighbors at increasing radius.
 *
 * Invariants:
 *
 * - The primary tag is always included as the first entry.
 * - Neighbor probes wrap modulo `bucketCount` so the result never references
 *   negative or out-of-range buckets.
 * - Output length equals the clamped `probeCount`; duplicates that arise from
 *   wrapping at small bucket spaces are absorbed by the underlying `Set`.
 */
export function embeddingBucketProbeTagsFromVector(
  embedding: number[],
  probeCount: number = DEFAULT_PROBE_COUNT,
  bucketCount: number = DEFAULT_BUCKET_COUNT,
): string[] {

  const primaryTag = embeddingBucketTagFromVector(embedding, bucketCount);
  const primary =
    Number.parseInt(primaryTag.split(`:`).pop() ?? `0`, 10) || 0;
  const count = Math.max(
    MIN_PROBE_COUNT,
    Math.min(MAX_PROBE_COUNT, probeCount),
  );

  const tags = new Set<string>();
  tags.add(primaryTag);

  // Walk outward in alternating left/right steps; stop once we have `count`
  // unique tags. The loop terminates because each iteration adds at most two
  // new tags within a finite bucket space.
  let radius = 1;

  while (tags.size < count) {
    const left = (primary - radius + bucketCount) % bucketCount;
    tags.add(`${LSH_TAG_PREFIX}${left}`);

    if (tags.size >= count) {
      break;
    }

    const right = (primary + radius) % bucketCount;
    tags.add(`${LSH_TAG_PREFIX}${right}`);
    radius += 1;
  }

  return [...tags];

}

/**
 * Convenience wrapper: embeds `text` then returns its LSH bucket tag.
 *
 * @param text - Free-form input text to embed and bucketize.
 * @param bucketCount - Total bucket-space size (mod). Defaults to
 *   {@link DEFAULT_BUCKET_COUNT}.
 * @returns Redis-friendly tag string of the form `vec:lsh:<bucket>`.
 */
export function embeddingBucketTagFromText(
  text: string,
  bucketCount: number = DEFAULT_BUCKET_COUNT,
): string {
  const emb = embedTextToVector(text);
  return embeddingBucketTagFromVector(emb, bucketCount);
}
