import { memNodeSchema, type MemNode } from './schema';

/** Treat node as suppressed for standard retrieval when score ≥ this or suppressUntil active (§4.3). */
export const RETRIEVAL_SUPPRESSION_SCORE_THRESHOLD = 1;

/**
 * Nodes hidden from keyed / standard retrieval surfaces (privileged GET may still return raw record).
 */
export function isHiddenByRetrievalSuppression(node: MemNode, nowMs: number = Date.now()): boolean {
  if (node.policy.suppressUntil) {
    if (Number.isFinite(Date.parse(node.policy.suppressUntil)) && Date.parse(node.policy.suppressUntil) > nowMs) {
      return true;
    }
  }
  return node.scores.suppression >= RETRIEVAL_SUPPRESSION_SCORE_THRESHOLD;
}

export type SuppressMemoryInput = {
  /** Overrides scores.suppression; defaults to threshold so node is hidden without an explicit score. */
  suppressionScore?: number;
  /** ISO8601 instant; hides until this time passes. Omit to leave unchanged. Pass null to clear. */
  suppressUntil?: string | null;
  /** Optional facet tag — for example workflow:suppressed */
  tag?: string;
};

export function applySuppressForRetrieval(node: MemNode, input: SuppressMemoryInput): MemNode {
  const now = new Date().toISOString();
  const suppression =
    input.suppressionScore ??
    Math.max(node.scores.suppression, RETRIEVAL_SUPPRESSION_SCORE_THRESHOLD);
  let tags = node.tags;
  if (input.tag) {
    tags = node.tags.includes(input.tag) ? node.tags : [...node.tags, input.tag];
  }
  const policy =
    input.suppressUntil === null
      ? { ...node.policy, suppressUntil: undefined }
      : input.suppressUntil !== undefined
        ? { ...node.policy, suppressUntil: input.suppressUntil }
        : node.policy;

  return memNodeSchema.parse({
    ...node,
    tags,
    updatedAt: now,
    scores: {
      ...node.scores,
      suppression,
    },
    policy,
  });
}

/** Default reinforcement cap per design §7 (soft cap for Phase 1 REST). */
export const DEFAULT_REINFORCEMENT_CAP = 10;

export function applyReinforcementDelta(node: MemNode, delta = 0.25, cap = DEFAULT_REINFORCEMENT_CAP): MemNode {
  const now = new Date().toISOString();
  const reinforcement = Math.min(cap, Math.max(0, node.scores.reinforcement + delta));
  return memNodeSchema.parse({
    ...node,
    updatedAt: now,
    scores: {
      ...node.scores,
      reinforcement,
    },
  });
}
