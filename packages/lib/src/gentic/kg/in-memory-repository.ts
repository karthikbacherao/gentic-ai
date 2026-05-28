import {
  knowledgeEdgeSchema,
  knowledgeNodeSchema,
  type KnowledgeEdge,
  type KnowledgeNode,
} from './schema';
import type {
  KnowledgeGraphRepository,
  ListKnowledgeNodesOptions,
  TenantGraphStats,
} from './repository';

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

    async clearTenantGraph(tenantId: string) {
      let nodesDeleted = 0;
      let edgesDeleted = 0;
      for (const key of [...nodes.keys()]) {
        if (key.startsWith(`${tenantId}:`)) {
          nodes.delete(key);
          nodesDeleted += 1;
        }
      }
      for (const key of [...edges.keys()]) {
        if (key.startsWith(`${tenantId}:`)) {
          edges.delete(key);
          edgesDeleted += 1;
        }
      }
      for (const key of [...fromIndex.keys()]) {
        if (key.startsWith(`${tenantId}:`)) {
          fromIndex.delete(key);
        }
      }
      return { nodesDeleted, edgesDeleted };
    },

    async listNodesInSpace(
      tenantId: string,
      userId: string,
      spaceName: string,
      options?: ListKnowledgeNodesOptions,
    ): Promise<KnowledgeNode[]> {
      const limit = Math.min(2000, Math.max(1, options?.limit ?? 500));
      const types = options?.nodeTypes;
      const collectionId = options?.knowledgeCollectionId;
      const out: KnowledgeNode[] = [];
      for (const n of nodes.values()) {
        if (
          n.tenantId !== tenantId ||
          n.userId !== userId ||
          n.spaceName !== spaceName
        ) {
          continue;
        }
        if (types && types.length > 0 && !types.includes(n.nodeType)) {
          continue;
        }
        if (
          collectionId &&
          n.knowledgeCollectionId &&
          n.knowledgeCollectionId !== collectionId
        ) {
          continue;
        }
        out.push(n);
        if (out.length >= limit) {
          break;
        }
      }
      return out;
    },

    async getTenantGraphStats(tenantId: string): Promise<TenantGraphStats> {
      const stats: TenantGraphStats = {
        sourceDocumentNodes: 0,
        sourceChunkNodes: 0,
        regionNodes: 0,
        entityNodes: 0,
        otherNodes: 0,
        edgeCount: edges.size,
      };
      for (const n of nodes.values()) {
        if (n.tenantId !== tenantId) {
          continue;
        }
        if (n.nodeType === `source_document`) {
          stats.sourceDocumentNodes += 1;
        } else if (n.nodeType === `source_chunk`) {
          stats.sourceChunkNodes += 1;
        } else if (n.nodeType === `knowledge_region`) {
          stats.regionNodes += 1;
        } else if (n.nodeType === `entity`) {
          stats.entityNodes += 1;
        } else {
          stats.otherNodes += 1;
        }
      }
      let edgeCount = 0;
      for (const e of edges.values()) {
        if (e.tenantId === tenantId) {
          edgeCount += 1;
        }
      }
      stats.edgeCount = edgeCount;
      return stats;
    },
  };
}
