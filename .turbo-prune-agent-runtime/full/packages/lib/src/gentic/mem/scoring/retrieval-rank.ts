import type { MemNode } from '../schema';

/**
 * Tunable weights for Phase 1 ranking (per-tenant presets land with tenant CMS later).
 */
export type RetrievalRankWeights = {
  relevance: number;
  recency: number;
  reinforcement: number;
  quality: number;
  suppressionPenalty: number;
};

export const DEFAULT_RETRIEVAL_RANK_WEIGHTS: RetrievalRankWeights = {
  relevance: 1,
  recency: 0.6,
  reinforcement: 0.45,
  quality: 0.35,
  suppressionPenalty: 1,
};

/**
 * Single scalar ranking score for sorting visible memory in keyed / hybrid paths (§3.3, §7).
 * Suppression enters as a penalty; fully suppressed rows should be removed before ranking.
 * Recency blends stored `scores.recency` with gradual time decay since `updatedAt`.
 */
export function retrievalRankScore(
  node: MemNode,
  nowMs: number,
  weights: RetrievalRankWeights = DEFAULT_RETRIEVAL_RANK_WEIGHTS
): number {
  const parsed = Date.parse(node.updatedAt);
  const staleMs = Number.isFinite(parsed) ? Math.max(0, nowMs - parsed) : 0;
  const ageHours = Math.max(1 / 240, staleMs / (1000 * 60 * 60));
  /** Down-rank stale items without rewriting stored scores (sweep jobs may refresh recency separately). */
  const recencyScale = Math.min(2.5, 1 / Math.sqrt(ageHours));
  const effRecency = node.scores.recency * recencyScale;

  return (
    weights.relevance * node.scores.relevanceBase +
    weights.recency * effRecency +
    weights.reinforcement * node.scores.reinforcement +
    weights.quality * node.scores.quality -
    weights.suppressionPenalty * node.scores.suppression
  );
}

/** Sort descending by retrieval rank score (deterministic tie-break: id). */
export function rankMemNodesByRetrieval(nodes: MemNode[], nowMs: number, weights?: RetrievalRankWeights): MemNode[] {
  const decorated = nodes.map((n) => ({
    node: n,
    score: retrievalRankScore(n, nowMs, weights),
  }));
  decorated.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.node.id.localeCompare(b.node.id);
  });
  return decorated.map((d) => d.node);
}
