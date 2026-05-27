import type Redis from 'ioredis';
import {
  knowledgeEdgeSchema,
  knowledgeNodeSchema,
  type KnowledgeEdge,
  type KnowledgeNode,
} from './schema';
import type { KnowledgeGraphRepository } from './repository';

const PREFIX = `knowledge:v1`;
const nk = (tenantId: string, id: string): string =>
  `${PREFIX}:n:${tenantId}:${id}`;
const sk = (
  tenantId: string,
  userId: string,
  spaceName: string,
): string => `${PREFIX}:zspace:${tenantId}:${userId}:${spaceName}`;
const ek = (tenantId: string, edgeId: string): string =>
  `${PREFIX}:e:${tenantId}:${edgeId}`;
const efk = (tenantId: string, fromNodeId: string): string =>
  `${PREFIX}:ef:${tenantId}:${fromNodeId}`;

function parseNode(raw: string | null): KnowledgeNode | null {
  if (!raw) {
    return null;
  }
  const json: unknown = JSON.parse(raw);
  const r = knowledgeNodeSchema.safeParse(json);
  return r.success ? r.data : null;
}

/**
 * Redis-backed KnowledgeGraph store (G2 Phase 1).
 */
export function createRedisKnowledgeGraphRepository(
  redis: Redis,
): KnowledgeGraphRepository {
  return {
    async upsertNode(node: KnowledgeNode): Promise<void> {
      const n = knowledgeNodeSchema.parse(node);
      const score = Date.parse(n.updatedAt);
      if (Number.isNaN(score)) {
        throw new Error(`INVALID_NODE_TIMESTAMP`);
      }
      const tx = redis.multi();
      tx.set(nk(n.tenantId, n.id), JSON.stringify(n));
      tx.zadd(sk(n.tenantId, n.userId, n.spaceName), score, n.id);
      await tx.exec();
    },

    async getNode(tenantId: string, nodeId: string): Promise<KnowledgeNode | null> {
      return parseNode(await redis.get(nk(tenantId, nodeId)));
    },

    async upsertEdge(edge: KnowledgeEdge): Promise<void> {
      const e = knowledgeEdgeSchema.parse(edge);
      const tx = redis.multi();
      tx.set(ek(e.tenantId, e.id), JSON.stringify(e));
      tx.sadd(efk(e.tenantId, e.fromNodeId), e.id);
      await tx.exec();
    },

    async listEdgesFrom(
      tenantId: string,
      fromNodeId: string,
    ): Promise<KnowledgeEdge[]> {
      const ids = await redis.smembers(efk(tenantId, fromNodeId));
      if (ids.length === 0) {
        return [];
      }
      const raw = await redis.mget(ids.map((id) => ek(tenantId, id)));
      return raw
        .map((r) => {
          if (!r) {
            return null;
          }
          const p = knowledgeEdgeSchema.safeParse(JSON.parse(r));
          return p.success ? p.data : null;
        })
        .filter((e): e is KnowledgeEdge => Boolean(e));
    },
  };
}
