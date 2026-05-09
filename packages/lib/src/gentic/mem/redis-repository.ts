import type Redis from 'ioredis';
import { memLinkSchema, memNodeSchema, type MemLink, type MemNode } from './schema';
import { type ListNodesOptions, type MemGraphRepository } from './repository';
import { MEM_NODE_EMBEDDING_ATTRIBUTE } from './retrieval/qna';
import { type MemSpaceKey } from './partition';

const PREFIX = 'agentmem:v1';
const nk = (tenantId: string, id: string): string => `${PREFIX}:n:${tenantId}:${id}`;
const sk = (tenantId: string, userId: string, spaceName: string): string =>
  `${PREFIX}:zspace:${tenantId}:${userId}:${spaceName}`;
const uk = (tenantId: string, userId: string): string => `${PREFIX}:u:${tenantId}:${userId}`;
const lk = (tenantId: string, linkId: string): string => `${PREFIX}:l:${tenantId}:${linkId}`;
const lfk = (tenantId: string, fromNodeId: string): string => `${PREFIX}:lf:${tenantId}:${fromNodeId}`;
const ltk = (tenantId: string, toNodeId: string): string => `${PREFIX}:lt:${tenantId}:${toNodeId}`;

function parseNode(raw: string | null): MemNode | null {
  if (!raw) return null;
  const json: unknown = JSON.parse(raw);
  const r = memNodeSchema.safeParse(json);
  return r.success ? r.data : null;
}

export function createRedisMemRepository(redis: Redis): MemGraphRepository {
  const cosine = (a: number[], b: number[]): number => {
    if (a.length !== b.length || a.length < 2) return -1;
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += (a[i] ?? 0) * (b[i] ?? 0);
      na += (a[i] ?? 0) * (a[i] ?? 0);
      nb += (b[i] ?? 0) * (b[i] ?? 0);
    }
    const d = Math.sqrt(na) * Math.sqrt(nb);
    return d > 1e-12 ? dot / d : -1;
  };

  return {
    async upsertNode(node: MemNode): Promise<void> {
      const n = memNodeSchema.parse(node);
      const score = Date.parse(n.updatedAt);
      if (Number.isNaN(score)) throw new Error('INVALID_NODE_TIMESTAMP');
      const tx = redis.multi();
      tx.set(nk(n.tenantId, n.id), JSON.stringify(n));
      tx.zadd(sk(n.tenantId, n.userId, n.spaceName), score, n.id);
      tx.sadd(uk(n.tenantId, n.userId), n.id);
      await tx.exec();
    },
    async getNode(tenantId: string, nodeId: string): Promise<MemNode | null> {
      return parseNode(await redis.get(nk(tenantId, nodeId)));
    },
    async listNodeIdsForUser(tenantId: string, userId: string): Promise<string[]> {
      return redis.smembers(uk(tenantId, userId));
    },
    async listNodesInSpace(scope: MemSpaceKey, options?: ListNodesOptions): Promise<MemNode[]> {
      const ids = await redis.zrevrange(sk(scope.tenantId, scope.userId, scope.spaceName), 0, (options?.limit ?? 100) - 1);
      if (ids.length === 0) return [];
      const payloads = await redis.mget(ids.map((id) => nk(scope.tenantId, id)));
      const tags = options?.tagsFilter ?? [];
      return payloads
        .map((p) => parseNode(p ?? null))
        .filter((n): n is MemNode => !!n && (tags.length === 0 || tags.every((t) => n.tags.includes(t))));
    },
    async listNodesByEmbedding(scope: MemSpaceKey, embedding: number[], options?: ListNodesOptions): Promise<MemNode[]> {
      if (!Array.isArray(embedding) || embedding.length < 2) return [];
      const allIds = await redis.zrange(sk(scope.tenantId, scope.userId, scope.spaceName), 0, -1);
      const cap = Math.min(5000, Math.max(1, options?.limit ?? 100) * 30);
      const payloads = await redis.mget(allIds.slice(-cap).map((id) => nk(scope.tenantId, id)));
      const tags = options?.tagsFilter ?? [];
      const rows: Array<{ node: MemNode; score: number }> = [];
      for (const p of payloads) {
        const node = parseNode(p ?? null);
        if (!node) continue;
        if (tags.length > 0 && !tags.every((t) => node.tags.includes(t))) continue;
        const rawEmb = (node.content.attributes ?? {})[MEM_NODE_EMBEDDING_ATTRIBUTE];
        if (!Array.isArray(rawEmb) || rawEmb.some((x) => typeof x !== 'number' || !Number.isFinite(x))) continue;
        rows.push({ node, score: cosine(embedding, rawEmb as number[]) });
      }
      rows.sort((a, b) => b.score - a.score);
      return rows.slice(0, Math.max(1, options?.limit ?? 100)).map((r) => r.node);
    },
    async deleteNode(tenantId: string, nodeId: string): Promise<void> {
      const node = parseNode(await redis.get(nk(tenantId, nodeId)));
      if (!node) return;
      const tx = redis.multi();
      tx.del(nk(tenantId, nodeId));
      tx.zrem(sk(tenantId, node.userId, node.spaceName), node.id);
      tx.srem(uk(tenantId, node.userId), node.id);
      await tx.exec();
    },
    async deleteAllForUser(tenantId: string, userId: string): Promise<number> {
      const ids = await redis.smembers(uk(tenantId, userId));
      for (const id of ids) await this.deleteNode(tenantId, id);
      return ids.length;
    },
    async upsertLink(link: MemLink): Promise<void> {
      const L = memLinkSchema.parse(link);
      const tx = redis.multi();
      tx.set(lk(L.tenantId, L.id), JSON.stringify(L));
      tx.sadd(lfk(L.tenantId, L.fromNodeId), L.id);
      tx.sadd(ltk(L.tenantId, L.toNodeId), L.id);
      await tx.exec();
    },
    async getLink(tenantId: string, linkId: string): Promise<MemLink | null> {
      const raw = await redis.get(lk(tenantId, linkId));
      if (!raw) return null;
      const p = memLinkSchema.safeParse(JSON.parse(raw));
      return p.success ? p.data : null;
    },
    async deleteLink(tenantId: string, linkId: string): Promise<void> {
      const raw = await redis.get(lk(tenantId, linkId));
      if (!raw) return;
      const p = memLinkSchema.safeParse(JSON.parse(raw));
      if (!p.success) return;
      const tx = redis.multi();
      tx.del(lk(tenantId, linkId));
      tx.srem(lfk(tenantId, p.data.fromNodeId), linkId);
      tx.srem(ltk(tenantId, p.data.toNodeId), linkId);
      await tx.exec();
    },
    async listLinksFrom(tenantId: string, fromNodeId: string): Promise<MemLink[]> {
      const ids = await redis.smembers(lfk(tenantId, fromNodeId));
      const raw = await redis.mget(ids.map((id) => lk(tenantId, id)));
      return raw
        .map((r) => (r ? memLinkSchema.safeParse(JSON.parse(r)) : null))
        .filter((p): p is { success: true; data: MemLink } => !!p?.success)
        .map((p) => p.data);
    },
    async listLinksTo(tenantId: string, toNodeId: string): Promise<MemLink[]> {
      const ids = await redis.smembers(ltk(tenantId, toNodeId));
      const raw = await redis.mget(ids.map((id) => lk(tenantId, id)));
      return raw
        .map((r) => (r ? memLinkSchema.safeParse(JSON.parse(r)) : null))
        .filter((p): p is { success: true; data: MemLink } => !!p?.success)
        .map((p) => p.data);
    },
  };
}
