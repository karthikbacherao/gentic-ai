import type Redis from 'ioredis';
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

    async clearTenantGraph(tenantId: string) {
      const patterns = [
        `${PREFIX}:n:${tenantId}:*`,
        `${PREFIX}:e:${tenantId}:*`,
        `${PREFIX}:ef:${tenantId}:*`,
        `${PREFIX}:zspace:${tenantId}:*`,
      ];
      let nodesDeleted = 0;
      let edgesDeleted = 0;

      for (const pattern of patterns) {
        let cursor = `0`;
        do {
          const [next, keys] = await redis.scan(
            cursor,
            `MATCH`,
            pattern,
            `COUNT`,
            200,
          );
          cursor = next;
          if (keys.length > 0) {
            await redis.del(...keys);
            if (pattern.includes(`:n:`)) {
              nodesDeleted += keys.length;
            } else if (pattern.includes(`:e:`)) {
              edgesDeleted += keys.length;
            }
          }
        } while (cursor !== `0`);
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
      const ids = await redis.zrange(sk(tenantId, userId, spaceName), 0, -1);
      if (ids.length === 0) {
        return [];
      }
      const raw = await redis.mget(ids.map((id) => nk(tenantId, id)));
      const out: KnowledgeNode[] = [];
      for (const r of raw) {
        const n = parseNode(r ?? null);
        if (!n) {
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
        edgeCount: 0,
      };

      const nodePattern = `${PREFIX}:n:${tenantId}:*`;
      let cursor = `0`;
      do {
        const [next, keys] = await redis.scan(
          cursor,
          `MATCH`,
          nodePattern,
          `COUNT`,
          200,
        );
        cursor = next;
        if (keys.length === 0) {
          continue;
        }
        const raw = await redis.mget(keys);
        for (const r of raw) {
          const n = parseNode(r ?? null);
          if (!n) {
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
      } while (cursor !== `0`);

      const edgePattern = `${PREFIX}:e:${tenantId}:*`;
      cursor = `0`;
      do {
        const [next, keys] = await redis.scan(
          cursor,
          `MATCH`,
          edgePattern,
          `COUNT`,
          200,
        );
        cursor = next;
        stats.edgeCount += keys.length;
      } while (cursor !== `0`);

      return stats;
    },
  };
}
