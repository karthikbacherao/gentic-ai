import type { KnowledgeEdge, KnowledgeNode } from './schema';

export type ClearTenantGraphResult = {
  nodesDeleted: number;
  edgesDeleted: number;
};

export type ListKnowledgeNodesOptions = {
  limit?: number;
  nodeTypes?: string[];
  knowledgeCollectionId?: string | null;
};

export type TenantGraphStats = {
  sourceDocumentNodes: number;
  sourceChunkNodes: number;
  regionNodes: number;
  entityNodes: number;
  otherNodes: number;
  edgeCount: number;
};

export type KnowledgeGraphRepository = {
  upsertNode: (node: KnowledgeNode) => Promise<void>;
  getNode: (tenantId: string, nodeId: string) => Promise<KnowledgeNode | null>;
  upsertEdge: (edge: KnowledgeEdge) => Promise<void>;
  listEdgesFrom: (
    tenantId: string,
    fromNodeId: string,
  ) => Promise<KnowledgeEdge[]>;
  /** Removes all nodes/edges for a tenant (G3 reconstruct). */
  clearTenantGraph: (tenantId: string) => Promise<ClearTenantGraphResult>;
  listNodesInSpace: (
    tenantId: string,
    userId: string,
    spaceName: string,
    options?: ListKnowledgeNodesOptions,
  ) => Promise<import('./schema').KnowledgeNode[]>;
  getTenantGraphStats: (tenantId: string) => Promise<TenantGraphStats>;
};
