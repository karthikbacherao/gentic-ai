import type { MemGraphRepository } from '../repository';
import type { MemCaller, MemPolicyGuard } from '../policy';
import type { MemSpaceKey } from '../partition';
import type { MemSpaceResolver } from '../space-resolver';
import type { MemNode } from '../schema';
import { isHiddenByRetrievalSuppression } from '../node-mutations';
import { rankMemNodesByRetrieval, type RetrievalRankWeights } from '../scoring/retrieval-rank';

export type KeyedRetrievalParams = MemSpaceKey & {
  tagsFilter?: string[];
  limit?: number;
  /** Optional tenant policy override for ranking composite (defaults in `DEFAULT_RETRIEVAL_RANK_WEIGHTS`). */
  rankWeights?: RetrievalRankWeights;
};

export type RetrievalExplainability = {
  mode: 'keyed';
  seedScopes: MemSpaceKey[];
  matchedIds: string[];
  suppressedSkips: number;
};

export type KeyedRetrievalResult = {
  nodes: MemNode[];
  explainability: RetrievalExplainability;
};

/**
 * Phase 1 keyed read (§3.1 mode 1) — deterministic reads by tenant/user/space (+ optional tags).
 */
export async function keyedRetrieval(
  repo: MemGraphRepository,
  policy: MemPolicyGuard,
  _spaces: MemSpaceResolver,
  params: KeyedRetrievalParams,
  caller?: MemCaller
): Promise<KeyedRetrievalResult> {
  const scope: MemSpaceKey = {
    tenantId: params.tenantId,
    userId: params.userId,
    spaceName: params.spaceName,
  };
  policy.ensureSpaceAccess(scope, caller, 'read');
  _spaces.assertSpaceAllowed(params.spaceName, params.tenantId, caller ?? {});

  const want = Math.min(500, Math.max(1, params.limit ?? 100));
  /** Over-fetch so suppression filtering can still return up to `want` hits (bounded). */
  const fetchBudget = Math.min(2000, want * 10 + 40);
  const raw = await repo.listNodesInSpace(scope, {
    limit: fetchBudget,
    tagsFilter: params.tagsFilter,
  });

  const nowMs = Date.now();
  const suppressedSkips = raw.filter((n) => isHiddenByRetrievalSuppression(n, nowMs)).length;
  const visible = raw.filter((n) => !isHiddenByRetrievalSuppression(n, nowMs));
  const ranked = rankMemNodesByRetrieval(visible, nowMs, params.rankWeights);
  const nodes = ranked.slice(0, want);

  const explainability: RetrievalExplainability = {
    mode: 'keyed',
    seedScopes: [scope],
    matchedIds: nodes.map((n) => n.id),
    suppressedSkips,
  };

  return { nodes, explainability };
}
