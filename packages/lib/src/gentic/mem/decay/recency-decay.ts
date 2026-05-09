import type { MemNode } from '../schema';
import { memNodeSchema } from '../schema';

/** Batch / Workflow Manager jobs apply this transform without implying a user-facing content edit — `updatedAt` is preserved so staleness anchors stay tied to substantive writes (§7). */

export type RecencyDecayConfig = {
  /** Exponential decay: recency halves every `halfLifeHours` elapsed since anchor time. */
  halfLifeHours: number;
  /** Floor so nodes never drift to numerical zero prematurely. */
  minRecencyScore: number;
  /** Prefer `updatedAt`; fall back to `eventTime`, then ingestion time semantics. */
  anchorField: 'updatedAt' | 'eventTime';
};

export const DEFAULT_RECENCY_DECAY_CONFIG: RecencyDecayConfig = {
  halfLifeHours: 24 * 7,
  minRecencyScore: 0.05,
  anchorField: 'updatedAt',
};

function anchorEpochMs(node: MemNode, cfg: RecencyDecayConfig): number {
  const iso = cfg.anchorField === 'eventTime' ? node.eventTime : node.updatedAt;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : Date.parse(node.updatedAt);
}

/**
 * Applies half-life exponential decay once to **`scores.recency`** only (`updatedAt` / `eventTime` unchanged).
 * Periodic sweeps re-call with fresh `asOfMs` for continued decay.
 */
export function applyRecencyHalfLifeDecay(
  node: MemNode,
  asOfMs: number,
  cfg: RecencyDecayConfig = DEFAULT_RECENCY_DECAY_CONFIG
): MemNode {
  const anchor = anchorEpochMs(node, cfg);
  if (!Number.isFinite(asOfMs) || !Number.isFinite(anchor)) {
    return node;
  }
  const ageHours = Math.max(0, (asOfMs - anchor) / (1000 * 60 * 60));
  const halfLives = ageHours / Math.max(cfg.halfLifeHours, 1 / 240);
  const decayFactor = Math.pow(0.5, halfLives);
  const recency = Math.max(cfg.minRecencyScore, node.scores.recency * decayFactor);
  return memNodeSchema.parse({
    ...node,
    scores: { ...node.scores, recency },
  });
}

const RECENCY_EPSILON = 1e-12;

/** Returns only nodes whose **`scores.recency`** materially changes — efficient batch upserts for sweeps. */
export function inferRecencyDecayUpdates(
  nodes: readonly MemNode[],
  asOfMs: number,
  cfg: RecencyDecayConfig = DEFAULT_RECENCY_DECAY_CONFIG
): MemNode[] {
  const changed: MemNode[] = [];
  for (const node of nodes) {
    const n = applyRecencyHalfLifeDecay(node, asOfMs, cfg);
    if (Math.abs(n.scores.recency - node.scores.recency) > RECENCY_EPSILON) {
      changed.push(n);
    }
  }
  return changed;
}
