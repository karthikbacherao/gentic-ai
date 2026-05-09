import type { MemGraphRepository, ListNodesOptions } from './repository';
import type { MemLink, MemNode } from './schema';
import type { MemSpaceKey } from './partition';
import { spaceIndexKey } from './partition';
import { MEM_NODE_EMBEDDING_ATTRIBUTE } from './retrieval/qna';

/**
 * In-memory MemGraph for unit tests and local dev (swap for Redis without changing retrieval).
 */
export class InMemoryMemRepository implements MemGraphRepository {
  private readonly nodes = new Map<string, MemNode>();
  private readonly spaceIndex = new Map<string, Set<string>>();
  private readonly userIndex = new Map<string, Set<string>>();
  private readonly linksByFrom = new Map<string, MemLink[]>();

  private nodeKey(tenantId: string, id: string): string {
    return `${tenantId}:${id}`;
  }

  private userKey(tenantId: string, userId: string): string {
    return `${tenantId}:${userId}`;
  }

  async upsertNode(node: MemNode): Promise<void> {
    const nk = this.nodeKey(node.tenantId, node.id);
    this.nodes.set(nk, node);
    const sk = spaceIndexKey(node.tenantId, node.userId, node.spaceName);
    let set = this.spaceIndex.get(sk);
    if (!set) {
      set = new Set();
      this.spaceIndex.set(sk, set);
    }
    set.add(node.id);
    const uk = this.userKey(node.tenantId, node.userId);
    let uset = this.userIndex.get(uk);
    if (!uset) {
      uset = new Set();
      this.userIndex.set(uk, uset);
    }
    uset.add(node.id);
  }

  async getNode(tenantId: string, nodeId: string): Promise<MemNode | null> {
    return this.nodes.get(this.nodeKey(tenantId, nodeId)) ?? null;
  }

  async listNodeIdsForUser(tenantId: string, userId: string): Promise<string[]> {
    const set = this.userIndex.get(this.userKey(tenantId, userId));
    if (!set) return [];
    return [...set];
  }

  async listNodesInSpace(scope: MemSpaceKey, options?: ListNodesOptions): Promise<MemNode[]> {
    const sk = spaceIndexKey(scope.tenantId, scope.userId, scope.spaceName);
    const ids = this.spaceIndex.get(sk);
    if (!ids || ids.size === 0) return [];
    const limit = options?.limit ?? 100;
    const tags = options?.tagsFilter ?? [];
    const out: MemNode[] = [];
    for (const id of ids) {
      const node = this.nodes.get(this.nodeKey(scope.tenantId, id));
      if (!node) continue;
      if (tags.length > 0 && !tags.every((t) => node.tags.includes(t))) continue;
      out.push(node);
    }
    out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
    return out.slice(0, limit);
  }

  async listNodesByEmbedding(
    scope: MemSpaceKey,
    embedding: number[],
    options?: ListNodesOptions,
  ): Promise<MemNode[]> {
    const sk = spaceIndexKey(scope.tenantId, scope.userId, scope.spaceName);
    const ids = this.spaceIndex.get(sk);
    if (!ids || ids.size === 0 || !Array.isArray(embedding) || embedding.length < 2) return [];

    const tags = options?.tagsFilter ?? [];
    const limit = Math.max(1, options?.limit ?? 100);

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

    const rows: Array<{ node: MemNode; score: number }> = [];
    for (const id of ids) {
      const node = this.nodes.get(this.nodeKey(scope.tenantId, id));
      if (!node) continue;
      if (tags.length > 0 && !tags.every((t) => node.tags.includes(t))) continue;
      const attrs = (node.content.attributes ?? {}) as Record<string, unknown>;
      const emb = attrs[MEM_NODE_EMBEDDING_ATTRIBUTE];
      if (!Array.isArray(emb)) continue;
      const vec: number[] = [];
      let ok = true;
      for (const x of emb) {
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
    return rows.slice(0, limit).map((r) => r.node);
  }

  async deleteNode(tenantId: string, nodeId: string): Promise<void> {
    const nk = this.nodeKey(tenantId, nodeId);
    const node = this.nodes.get(nk);
    if (!node) return;
    for (const [k, list] of [...this.linksByFrom.entries()]) {
      if (!k.startsWith(`${tenantId}:`)) continue;
      const next = list.filter((l) => l.fromNodeId !== nodeId && l.toNodeId !== nodeId);
      if (next.length === list.length) continue;
      if (next.length === 0) this.linksByFrom.delete(k);
      else this.linksByFrom.set(k, next);
    }
    this.nodes.delete(nk);
    const sk = spaceIndexKey(tenantId, node.userId, node.spaceName);
    this.spaceIndex.get(sk)?.delete(nodeId);
    this.userIndex.get(this.userKey(tenantId, node.userId))?.delete(nodeId);
  }

  async deleteAllForUser(tenantId: string, userId: string): Promise<number> {
    const uk = this.userKey(tenantId, userId);
    const ids = this.userIndex.get(uk);
    if (!ids) return 0;
    let n = 0;
    for (const id of [...ids]) {
      await this.deleteNode(tenantId, id);
      n += 1;
    }
    return n;
  }

  async upsertLink(link: MemLink): Promise<void> {
    const key = `${link.tenantId}:${link.fromNodeId}`;
    const list = this.linksByFrom.get(key) ?? [];
    const next = list.filter((l) => l.id !== link.id);
    next.push(link);
    this.linksByFrom.set(key, next);
  }

  async getLink(tenantId: string, linkId: string): Promise<MemLink | null> {
    for (const list of this.linksByFrom.values()) {
      const found = list.find((l) => l.id === linkId && l.tenantId === tenantId);
      if (found) return found;
    }
    return null;
  }

  async deleteLink(tenantId: string, linkId: string): Promise<void> {
    for (const [k, list] of [...this.linksByFrom.entries()]) {
      if (!k.startsWith(`${tenantId}:`)) continue;
      const next = list.filter((l) => l.id !== linkId);
      if (next.length === list.length) continue;
      if (next.length === 0) this.linksByFrom.delete(k);
      else this.linksByFrom.set(k, next);
      return;
    }
  }

  async listLinksFrom(tenantId: string, fromNodeId: string): Promise<MemLink[]> {
    return [...(this.linksByFrom.get(`${tenantId}:${fromNodeId}`) ?? [])];
  }

  async listLinksTo(tenantId: string, toNodeId: string): Promise<MemLink[]> {
    const out: MemLink[] = [];
    for (const list of this.linksByFrom.values()) {
      for (const l of list) {
        if (l.tenantId === tenantId && l.toNodeId === toNodeId) out.push(l);
      }
    }
    return out;
  }
}
