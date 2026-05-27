import {
  knowledgeEdgeSchema,
  knowledgeNodeSchema,
  type KnowledgeEdge,
  type KnowledgeNode,
} from './schema';
import type { KnowledgeGraphRepository } from './repository';

/**
 * In-process KnowledgeGraph store for tests and dev without Redis.
 */
export function createInMemoryKnowledgeGraphRepository(): KnowledgeGraphRepository {
  const nodes = new Map<string, KnowledgeNode>();
  const edges = new Map<string, KnowledgeEdge>();
  const fromIndex = new Map<string, Set<string>>();

  const nodeKey = (tenantId: string, id: string): string =>
    `${tenantId}:${id}`;

  return {
    async upsertNode(node: KnowledgeNode): Promise<void> {
      const n = knowledgeNodeSchema.parse(node);
      nodes.set(nodeKey(n.tenantId, n.id), n);
    },

    async getNode(tenantId: string, nodeId: string): Promise<KnowledgeNode | null> {
      return nodes.get(nodeKey(tenantId, nodeId)) ?? null;
    },

    async upsertEdge(edge: KnowledgeEdge): Promise<void> {
      const e = knowledgeEdgeSchema.parse(edge);
      edges.set(nodeKey(e.tenantId, e.id), e);
      const fk = nodeKey(e.tenantId, e.fromNodeId);
      const set = fromIndex.get(fk) ?? new Set<string>();
      set.add(e.id);
      fromIndex.set(fk, set);
    },

    async listEdgesFrom(
      tenantId: string,
      fromNodeId: string,
    ): Promise<KnowledgeEdge[]> {
      const ids = fromIndex.get(nodeKey(tenantId, fromNodeId));
      if (!ids) {
        return [];
      }
      return [...ids]
        .map((id) => edges.get(nodeKey(tenantId, id)))
        .filter((e): e is KnowledgeEdge => Boolean(e));
    },
  };
}
