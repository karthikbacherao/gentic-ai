import type Redis from 'ioredis';
import {
  memLinkSchema,
  memNodeSchema,
  MEM_NODE_EMBEDDING_ATTRIBUTE,
  type MemGraphRepository,
  type MemLink,
  type MemNode,
  type MemSpaceKey,
  type ListNodesOptions,
} from '@repo/lib/gentic/mem';

const PREFIX = 'agentmem:v1';

function nk(tenantId: string, id: string): string {
  return `${PREFIX}:n:${tenantId}:${id}`;
}

function sk(tenantId: string, userId: string, spaceName: string): string {
  return `${PREFIX}:zspace:${tenantId}:${userId}:${spaceName}`;
}

function uk(tenantId: string, userId: string): string {
  return `${PREFIX}:u:${tenantId}:${userId}`;
}

function lk(tenantId: string, linkId: string): string {
  return `${PREFIX}:l:${tenantId}:${linkId}`;
}

function lfk(tenantId: string, fromNodeId: string): string {
  return `${PREFIX}:lf:${tenantId}:${fromNodeId}`;
}

function ltk(tenantId: string, toNodeId: string): string {
  return `${PREFIX}:lt:${tenantId}:${toNodeId}`;
}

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
      const x = a[i]!;
      const y = b[i]!;
      dot += x * y;
      na += x * x;
      nb += y * y;
    }
    const d = Math.sqrt(na) * Math.sqrt(nb);
    return d > 1e-12 ? dot / d : -1;
  };

  return {
    async upsertNode(node: MemNode): Promise<void> {
      const n = memNodeSchema.parse(node);
      const score = Date.parse(n.updatedAt);
      if (Number.isNaN(score)) {
        throw new Error('INVALID_NODE_TIMESTAMP');
      }
      const tx = redis.multi();
      tx.set(nk(n.tenantId, n.id), JSON.stringify(n));
      tx.zadd(sk(n.tenantId, n.userId, n.spaceName), score, n.id);
      tx.sadd(uk(n.tenantId, n.userId), n.id);
      await tx.exec();
    },

    async getNode(tenantId: string, nodeId: string): Promise<MemNode | null> {
      const raw = await redis.get(nk(tenantId, nodeId));
      return parseNode(raw);
    },

    async listNodeIdsForUser(tenantId: string, userId: string): Promise<string[]> {
      return redis.smembers(uk(tenantId, userId));
    },

    async listNodesInSpace(scope: MemSpaceKey, options?: ListNodesOptions): Promise<MemNode[]> {
      const zk = sk(scope.tenantId, scope.userId, scope.spaceName);
      const limit = Math.max(0, options?.limit ?? 100) || 100;
      const ids = await redis.zrevrange(zk, 0, limit - 1);
      if (ids.length === 0) return [];
      const keys = ids.map((id) => nk(scope.tenantId, id));
      const payloads = await redis.mget(keys);
      const tags = options?.tagsFilter ?? [];
      const nodes: MemNode[] = [];
      for (let i = 0; i < payloads.length; i++) {
        const node = parseNode(payloads[i] ?? null);
        if (!node) continue;
        if (tags.length > 0 && !tags.every((t) => node.tags.includes(t))) continue;
        nodes.push(node);
      }
      return nodes;
    },

    async listNodesByEmbedding(scope: MemSpaceKey, embedding: number[], options?: ListNodesOptions): Promise<MemNode[]> {
      if (!Array.isArray(embedding) || embedding.length < 2) return [];
      const zk = sk(scope.tenantId, scope.userId, scope.spaceName);
      const allIds = await redis.zrange(zk, 0, -1);
      if (allIds.length === 0) return [];

      const cap = Math.min(5000, Math.max(1, options?.limit ?? 100) * 30);
      const ids = allIds.slice(-cap);
      const keys = ids.map((id) => nk(scope.tenantId, id));
      const payloads = await redis.mget(keys);
      const tags = options?.tagsFilter ?? [];
      const rows: Array<{ node: MemNode; score: number }> = [];

      for (let i = 0; i < payloads.length; i++) {
        const node = parseNode(payloads[i] ?? null);
        if (!node) continue;
        if (tags.length > 0 && !tags.every((t) => node.tags.includes(t))) continue;
        const attrs = (node.content.attributes ?? {}) as Record<string, unknown>;
        const rawEmb = attrs[MEM_NODE_EMBEDDING_ATTRIBUTE];
        if (!Array.isArray(rawEmb)) continue;
        const vec: number[] = [];
        let ok = true;
        for (const x of rawEmb) {
          if (typeof x !== 'number' || !Number.isFinite(x)) {
            ok = false;
            break;
          }
          vec.push(x);
        }
        if (!ok) continue;
        const score = cosine(embedding, vec);
        if (!Number.isFinite(score) || score <= -1) continue;
        rows.push({ node, score });
      }

      rows.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.node.id.localeCompare(b.node.id);
      });
      return rows.slice(0, Math.max(1, options?.limit ?? 100)).map((r) => r.node);
    },

    async deleteNode(tenantId: string, nodeId: string): Promise<void> {
      const raw = await redis.get(nk(tenantId, nodeId));
      const node = parseNode(raw ?? null);
      if (!node) return;

      const outgoingIds = await redis.smembers(lfk(tenantId, nodeId));
      const incomingIds = await redis.smembers(ltk(tenantId, nodeId));
      const linkIdSet = new Set([...outgoingIds, ...incomingIds]);
      for (const lid of linkIdSet) {
        const lr = await redis.get(lk(tenantId, lid));
        const linkParsed = lr ? memLinkSchema.safeParse(JSON.parse(lr)) : null;
        if (!linkParsed?.success) continue;
        const L = linkParsed.data;
        const m = redis.multi();
        m.del(lk(tenantId, L.id));
        m.srem(lfk(tenantId, L.fromNodeId), L.id);
        m.srem(ltk(tenantId, L.toNodeId), L.id);
        await m.exec();
      }

      const tx = redis.multi();
      tx.del(nk(tenantId, nodeId));
      tx.zrem(sk(tenantId, node.userId, node.spaceName), node.id);
      tx.srem(uk(tenantId, node.userId), node.id);
      await tx.exec();
    },

    async deleteAllForUser(tenantId: string, userId: string): Promise<number> {
      const ids = await redis.smembers(uk(tenantId, userId));
      let removed = 0;
      for (const id of ids) {
        await this.deleteNode(tenantId, id);
        removed += 1;
      }
      return removed;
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
      const parsed = memLinkSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    },

    async deleteLink(tenantId: string, linkId: string): Promise<void> {
      const raw = await redis.get(lk(tenantId, linkId));
      if (!raw) return;
      const parsed = memLinkSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return;
      const L = parsed.data;
      if (L.tenantId !== tenantId || L.id !== linkId) return;
      const m = redis.multi();
      m.del(lk(tenantId, linkId));
      m.srem(lfk(tenantId, L.fromNodeId), linkId);
      m.srem(ltk(tenantId, L.toNodeId), linkId);
      await m.exec();
    },

    async listLinksFrom(tenantId: string, fromNodeId: string): Promise<MemLink[]> {
      const ids = await redis.smembers(lfk(tenantId, fromNodeId));
      if (ids.length === 0) return [];
      const keys = ids.map((id) => lk(tenantId, id));
      const raw = await redis.mget(keys);
      const links: MemLink[] = [];
      for (const r of raw) {
        if (!r) continue;
        const parsed = memLinkSchema.safeParse(JSON.parse(r));
        if (parsed.success) links.push(parsed.data);
      }
      return links;
    },

    async listLinksTo(tenantId: string, toNodeId: string): Promise<MemLink[]> {
      const ids = await redis.smembers(ltk(tenantId, toNodeId));
      if (ids.length === 0) return [];
      const keys = ids.map((id) => lk(tenantId, id));
      const raw = await redis.mget(keys);
      const links: MemLink[] = [];
      for (const r of raw) {
        if (!r) continue;
        const parsed = memLinkSchema.safeParse(JSON.parse(r));
        if (parsed.success) links.push(parsed.data);
      }
      return links;
    },
  };
}
