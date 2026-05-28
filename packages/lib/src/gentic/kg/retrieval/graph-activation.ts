import type { KgActivationProfile } from '../activation-profile';
import type { KnowledgeGraphRepository } from '../repository';
import type { KnowledgeEdge, KnowledgeNode } from '../schema';

export type GraphActivationParams = {
  tenantId: string;
  seedNodeIds: string[];
  profile: KgActivationProfile;
};

export type GraphActivationResult = {
  nodes: KnowledgeNode[];
  traversedEdgeCount: number;
  seedNodeIds: string[];
};

/**
 * Bounded BFS graph activation from vector seeds (G4).
 */
export async function activateKnowledgeGraph(
  repo: KnowledgeGraphRepository,
  params: GraphActivationParams,
): Promise<GraphActivationResult> {
  const depthCap = Math.min(6, Math.max(0, params.profile.triggerDepth));
  const fanout = Math.min(50, Math.max(1, params.profile.maxFanoutPerHop));
  const maxNodes = Math.min(500, Math.max(1, params.profile.maxGraphNodes));
  const allowedEdgeTypes = new Set(params.profile.expandEdgeTypes);

  const byId = new Map<string, KnowledgeNode>();
  let traversedEdgeCount = 0;

  type Frontier = { id: string; hop: number };
  const queue: Frontier[] = [];

  for (const sid of params.seedNodeIds) {
    const n = await repo.getNode(params.tenantId, sid);
    if (!n) {
      continue;
    }
    byId.set(n.id, n);
    queue.push({ id: n.id, hop: 0 });
  }

  const scheduled = new Set(params.seedNodeIds);

  while (queue.length > 0 && byId.size < maxNodes) {
    const cur = queue.shift();
    if (!cur || cur.hop >= depthCap) {
      continue;
    }

    const edges = await repo.listEdgesFrom(params.tenantId, cur.id);
    const filtered = edges
      .filter((e: KnowledgeEdge) => allowedEdgeTypes.has(e.relationType))
      .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));

    let used = 0;
    for (const edge of filtered) {
      if (used >= fanout || byId.size >= maxNodes) {
        break;
      }
      used += 1;
      traversedEdgeCount += 1;

      const nextHop = cur.hop + 1;
      if (nextHop > depthCap) {
        continue;
      }

      const to = await repo.getNode(params.tenantId, edge.toNodeId);
      if (!to) {
        continue;
      }

      if (!byId.has(to.id)) {
        byId.set(to.id, to);
      }

      if (nextHop < depthCap && !scheduled.has(to.id)) {
        scheduled.add(to.id);
        queue.push({ id: to.id, hop: nextHop });
      }
    }
  }

  return {
    nodes: [...byId.values()],
    traversedEdgeCount,
    seedNodeIds: [...new Set(params.seedNodeIds)],
  };
}
