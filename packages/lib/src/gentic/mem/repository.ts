import type { MemLink, MemNode } from './schema';
import type { MemSpaceKey } from './partition';

export type ListNodesOptions = {
  limit?: number;
  /** If set, node must contain every listed tag string. */
  tagsFilter?: string[];
};

export type VectorSearchOptions = {
  limit?: number;
  /** If set, node must contain every listed tag string. */
  tagsFilter?: string[];
};

export interface MemGraphRepository {
  upsertNode(node: MemNode): Promise<void>;
  getNode(tenantId: string, nodeId: string): Promise<MemNode | null>;
  /** All node IDs owned by **`tenantId` + `userId`** (sweep/checkpoint walkers). */
  listNodeIdsForUser(tenantId: string, userId: string): Promise<string[]>;
  listNodesInSpace(scope: MemSpaceKey, options?: ListNodesOptions): Promise<MemNode[]>;
  /** Vector nearest-neighbor retrieval in one tenant/user/space partition. */
  listNodesByEmbedding(scope: MemSpaceKey, embedding: number[], options?: VectorSearchOptions): Promise<MemNode[]>;
  deleteNode(tenantId: string, nodeId: string): Promise<void>;
  /** Returns number of nodes removed. */
  deleteAllForUser(tenantId: string, userId: string): Promise<number>;
  upsertLink(link: MemLink): Promise<void>;
  /** Load a link by id (**`tenantId` + `linkId`** composite key). */
  getLink(tenantId: string, linkId: string): Promise<MemLink | null>;
  /** Removes link record and both direction indexes. No-op if missing. */
  deleteLink(tenantId: string, linkId: string): Promise<void>;
  listLinksFrom(tenantId: string, fromNodeId: string): Promise<MemLink[]>;
  /** Links pointing **into** `toNodeId` (incoming edges). */
  listLinksTo(tenantId: string, toNodeId: string): Promise<MemLink[]>;
}
