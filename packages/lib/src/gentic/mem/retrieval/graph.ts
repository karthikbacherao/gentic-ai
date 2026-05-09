import type { MemGraphRepository } from '../repository';
import type { MemCaller, MemPolicyGuard } from '../policy';
import type { MemSpaceKey } from '../partition';
import type { MemSpaceResolver } from '../space-resolver';
import type { MemNode } from '../schema';
import { isHiddenByRetrievalSuppression } from '../node-mutations';
import { rankMemNodesByRetrieval, type RetrievalRankWeights } from '../scoring/retrieval-rank';

export type GraphRetrievalParams = MemSpaceKey & {
  seedNodeIds: string[];
  /** Max hops from any seed (Phase 1 default 2, cap 6). */
  depth: number;
  /** Max outgoing edges explored per node per hop. */
  maxFanoutPerHop: number;
  limit: number;
  rankWeights?: RetrievalRankWeights;
  tagsFilter?: string[];
};

export type GraphRetrievalExplainability = {
  mode: 'graph';
  seedScopes: MemSpaceKey[];
  seedNodeIds: string[];
  /** Directed edges considered when expanding from non-suppressed nodes. */
  traversedEdgeCount: number;
  matchedIds: string[];
  suppressedSkips: number;
  depthCap: number;
  maxFanoutPerHop: number;
};

export type GraphRetrievalResult = {
  nodes: MemNode[];
  explainability: GraphRetrievalExplainability;
};

function inScope(node: MemNode, scope: MemSpaceKey): boolean {
  return (
    node.tenantId === scope.tenantId &&
    node.userId === scope.userId &&
    node.spaceName === scope.spaceName
  );
}

/**
 * Phase 1 graph read (§3.1 mode 5) — weighted directed expansion from seeds within the same user + space partition.
 * Suppressed vertices are excluded from results and do not expand the frontier.
 */
export async function graphRetrieval(
  repo: MemGraphRepository,
  policy: MemPolicyGuard,
  spaces: MemSpaceResolver,
  params: GraphRetrievalParams,
  caller?: MemCaller
): Promise<GraphRetrievalResult> {
  const scope: MemSpaceKey = {
    tenantId: params.tenantId,
    userId: params.userId,
    spaceName: params.spaceName,
  };
  policy.ensureSpaceAccess(scope, caller, 'read');
  spaces.assertSpaceAllowed(params.spaceName, params.tenantId, caller ?? {});

  const want = Math.min(500, Math.max(1, params.limit));
  const depthCap = Math.min(6, Math.max(1, params.depth));
  const fanout = Math.min(50, Math.max(1, params.maxFanoutPerHop));
  const nowMs = Date.now();

  const byId = new Map<string, MemNode>();
  let suppressedSkips = 0;
  let traversedEdgeCount = 0;

  const seeds: MemNode[] = [];
  for (const sid of params.seedNodeIds) {
    const n = await repo.getNode(params.tenantId, sid);
    if (!n || !inScope(n, scope)) {
      continue;
    }
    if (isHiddenByRetrievalSuppression(n, nowMs)) {
      suppressedSkips++;
      continue;
    }
    seeds.push(n);
    byId.set(n.id, n);
  }

  /** `hop` = graph distance (edge count) from the nearest qualifying seed; seed at 0. */
  type Frontier = { id: string; hop: number };
  const queue: Frontier[] = seeds.map((s) => ({ id: s.id, hop: 0 }));
  const scheduledExpand = new Set<string>(seeds.map((s) => s.id));

  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur) break;
    /** Expand outbound edges while still strictly inside the configured hop budget. */
    if (cur.hop >= depthCap) continue;

    const from = await repo.getNode(params.tenantId, cur.id);
    if (!from || !inScope(from, scope) || isHiddenByRetrievalSuppression(from, nowMs)) {
      continue;
    }

    const links = await repo.listLinksFrom(params.tenantId, cur.id);
    links.sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));

    let used = 0;
    for (const link of links) {
      if (used >= fanout) break;
      used++;
      traversedEdgeCount++;

      const nextHop = cur.hop + 1;
      if (nextHop > depthCap) continue;

      const to = await repo.getNode(params.tenantId, link.toNodeId);
      if (!to || !inScope(to, scope)) continue;
      if (isHiddenByRetrievalSuppression(to, nowMs)) {
        suppressedSkips++;
        continue;
      }

      if (!byId.has(to.id)) {
        byId.set(to.id, to);
      }
      if (nextHop < depthCap && !scheduledExpand.has(to.id)) {
        scheduledExpand.add(to.id);
        queue.push({ id: to.id, hop: nextHop });
      }
    }
  }

  let candidates = [...byId.values()];
  const tags = params.tagsFilter ?? [];
  if (tags.length > 0) {
    candidates = candidates.filter((n) => tags.every((t) => n.tags.includes(t)));
  }

  const ranked = rankMemNodesByRetrieval(candidates, nowMs, params.rankWeights);
  const nodes = ranked.slice(0, want);

  const explainability: GraphRetrievalExplainability = {
    mode: 'graph',
    seedScopes: [scope],
    seedNodeIds: [...new Set(params.seedNodeIds)],
    traversedEdgeCount,
    matchedIds: nodes.map((n) => n.id),
    suppressedSkips,
    depthCap,
    maxFanoutPerHop: fanout,
  };

  return { nodes, explainability };
}
