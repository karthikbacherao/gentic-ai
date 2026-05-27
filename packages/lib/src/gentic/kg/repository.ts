import type { KnowledgeEdge, KnowledgeNode } from './schema';

export type KnowledgeGraphRepository = {
  upsertNode: (node: KnowledgeNode) => Promise<void>;
  getNode: (tenantId: string, nodeId: string) => Promise<KnowledgeNode | null>;
  upsertEdge: (edge: KnowledgeEdge) => Promise<void>;
  listEdgesFrom: (
    tenantId: string,
    fromNodeId: string,
  ) => Promise<KnowledgeEdge[]>;
};
