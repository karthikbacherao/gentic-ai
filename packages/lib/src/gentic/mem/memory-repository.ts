/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module memory-repository
 *
 * In-memory {@link MemGraphRepository} implementation used for unit tests,
 * integration harnesses, and local development. Mirrors the same contract
 * the Redis-backed repository implements so retrieval modules are oblivious
 * to the underlying store.
 *
 * Invariants:
 *
 * - All membership stores are partitioned by `tenantId`; multiple tenants
 *   may coexist within one instance.
 * - All async methods are synchronous internally; the `Promise` return type
 *   exists only to satisfy the {@link MemGraphRepository} interface.
 * - Not durable: contents are lost on process exit.
 */

import type {
  MemGraphRepository,
  ListNodesOptions,
  VectorSearchOptions,
} from './repository';
import type { MemLink, MemNode } from './schema';
import type { MemSpaceKey } from './partition';
import { spaceIndexKey } from './partition';
import { MEM_NODE_EMBEDDING_ATTRIBUTE } from './retrieval/qna';

/** Default cap for `listNodesInSpace` / `listNodesByEmbedding` results. */
const DEFAULT_LIST_LIMIT = 100;

/** Minimum vector length we consider valid for cosine scoring. */
const MIN_VECTOR_LENGTH = 2;

/** Cosine miss sentinel returned for mismatched / degenerate vectors. */
const COSINE_MISS = -1;

/** Numerical floor for the cosine denominator (avoids divide-by-zero). */
const COSINE_DENOMINATOR_FLOOR = 1e-12;

/**
 * Composite key separator used inside in-memory `Map` keys. Kept to a single
 * character to avoid bloating per-key memory in large test corpora.
 */
const KEY_SEPARATOR = `:`;

/**
 * Computes cosine similarity between two equal-length numeric vectors.
 *
 * @param a - First vector.
 * @param b - Second vector.
 * @returns Cosine similarity in `[-1, 1]`, or {@link COSINE_MISS} when the
 *   vectors are mismatched in length, too short, or have a degenerate norm.
 *
 * Invariants:
 *
 * - Pure function with no I/O or external dependencies.
 * - Symmetric: `cosineSimilarity(a, b) === cosineSimilarity(b, a)`.
 */
function cosineSimilarity(a: number[], b: number[]): number {

  if (a.length !== b.length || a.length < MIN_VECTOR_LENGTH) {
    return COSINE_MISS;
  }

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

  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > COSINE_DENOMINATOR_FLOOR ? dot / denom : COSINE_MISS;

}

/**
 * Reads and sanitizes the embedding vector stored on a node.
 *
 * @param node - Candidate node to inspect.
 * @returns A finite numeric array, or `null` when the node has no embedding
 *   or the stored value is not a fully-finite numeric array.
 */
function readNodeEmbedding(node: MemNode): number[] | null {

  const attrs = (node.content.attributes ?? {}) as Record<string, unknown>;
  const raw = attrs[MEM_NODE_EMBEDDING_ATTRIBUTE];

  if (!Array.isArray(raw)) {
    return null;
  }

  const out: number[] = [];

  for (const x of raw) {
    if (typeof x !== `number` || !Number.isFinite(x)) {
      return null;
    }
    out.push(x);
  }

  return out;

}

/**
 * Returns true when `node.tags` includes every tag in `required`. An empty
 * `required` list always matches (no-op filter).
 *
 * @param node - Node whose tags are inspected.
 * @param required - Tags that must all be present on the node.
 */
function nodeMatchesTagFilter(
  node: MemNode,
  required: string[],
): boolean {

  if (required.length === 0) {
    return true;
  }

  return required.every((t) => node.tags.includes(t));

}

/**
 * Comparator that orders nodes by `updatedAt` **descending** (most recent
 * first). Relies on ISO 8601 strings being lexicographically orderable.
 */
function byUpdatedAtDesc(a: MemNode, b: MemNode): number {
  return b.updatedAt.localeCompare(a.updatedAt);
}

/**
 * Comparator for embedding-scored rows: highest score first, with stable
 * tie-breaking by node id ascending so equal-score results are deterministic.
 *
 * @param a - First scored row.
 * @param b - Second scored row.
 */
function byScoreDescThenIdAsc(
  a: { node: MemNode; score: number },
  b: { node: MemNode; score: number },
): number {

  if (a.score !== b.score) {
    return b.score - a.score;
  }

  return a.node.id.localeCompare(b.node.id);

}

/**
 * In-memory {@link MemGraphRepository} implementation.
 *
 * Backed by plain `Map` / `Set` structures; intended for unit tests,
 * integration harnesses, and local development. Production code should use
 * the Redis-backed equivalent so writes persist beyond the process lifetime.
 */
export class InMemoryMemRepository implements MemGraphRepository {

  /** Primary node store keyed by `<tenantId>:<nodeId>`. */
  private readonly nodes = new Map<string, MemNode>();

  /** Per-space membership index keyed by `spaceIndexKey(...)`. */
  private readonly spaceIndex = new Map<string, Set<string>>();

  /** Per-user membership index keyed by `<tenantId>:<userId>`. */
  private readonly userIndex = new Map<string, Set<string>>();

  /** Outgoing-link index keyed by `<tenantId>:<fromNodeId>`. */
  private readonly linksByFrom = new Map<string, MemLink[]>();

  /** Composite key used by the primary `nodes` map. */
  private nodeKey(
    tenantId: string,
    id: string,
  ): string {
    return `${tenantId}${KEY_SEPARATOR}${id}`;
  }

  /** Composite key used by the per-user membership index. */
  private userKey(
    tenantId: string,
    userId: string,
  ): string {
    return `${tenantId}${KEY_SEPARATOR}${userId}`;
  }

  /**
   * Inserts or replaces a node and refreshes its space and user membership
   * indexes within the node's tenant.
   *
   * @param node - Fully-validated `MemNode` to persist.
   *
   * Invariants:
   *
   * - `node.tenantId`, `node.userId`, and `node.spaceName` are all non-empty
   *   (enforced upstream by the Zod schema).
   * - Idempotent on `node.id`: re-upserting the same id replaces the stored
   *   node and keeps both indexes in sync.
   */
  async upsertNode(node: MemNode): Promise<void> {

    this.nodes.set(this.nodeKey(node.tenantId, node.id), node);

    const spaceKey = spaceIndexKey(
      node.tenantId,
      node.userId,
      node.spaceName,
    );
    let spaceMembers = this.spaceIndex.get(spaceKey);

    if (!spaceMembers) {
      spaceMembers = new Set();
      this.spaceIndex.set(spaceKey, spaceMembers);
    }

    spaceMembers.add(node.id);

    const userKey = this.userKey(node.tenantId, node.userId);
    let userMembers = this.userIndex.get(userKey);

    if (!userMembers) {
      userMembers = new Set();
      this.userIndex.set(userKey, userMembers);
    }

    userMembers.add(node.id);

  }

  /**
   * Loads a node by its tenant-scoped id.
   *
   * @param tenantId - Tenant boundary for the lookup.
   * @param nodeId - Node identifier within the tenant.
   * @returns The matching node, or `null` when no record exists.
   */
  async getNode(
    tenantId: string,
    nodeId: string,
  ): Promise<MemNode | null> {
    return this.nodes.get(this.nodeKey(tenantId, nodeId)) ?? null;
  }

  /**
   * Returns every node id owned by `tenantId` + `userId` (used by sweeps and
   * checkpoint walkers).
   *
   * @param tenantId - Tenant boundary for the listing.
   * @param userId - End-user memory compartment within the tenant.
   * @returns A snapshot array of node ids; safe to iterate while writing.
   */
  async listNodeIdsForUser(
    tenantId: string,
    userId: string,
  ): Promise<string[]> {

    const ids = this.userIndex.get(this.userKey(tenantId, userId));

    if (!ids) {
      return [];
    }

    return [...ids];

  }

  /**
   * Lists nodes in one tenant/user/space partition, newest first.
   *
   * @param scope - Tenant + user + space partition to scan.
   * @param options - Optional `limit` (default {@link DEFAULT_LIST_LIMIT})
   *   and `tagsFilter` (all tags must be present on the node).
   * @returns Up to `limit` nodes ordered by `updatedAt` descending.
   *
   * Invariants:
   *
   * - Returns an empty array (never `null`) when the partition is empty.
   * - Sort is stable for equal `updatedAt` values via `localeCompare`.
   */
  async listNodesInSpace(
    scope: MemSpaceKey,
    options?: ListNodesOptions,
  ): Promise<MemNode[]> {

    const spaceKey = spaceIndexKey(
      scope.tenantId,
      scope.userId,
      scope.spaceName,
    );
    const ids = this.spaceIndex.get(spaceKey);

    if (!ids || ids.size === 0) {
      return [];
    }

    const limit = options?.limit ?? DEFAULT_LIST_LIMIT;
    const tags = options?.tagsFilter ?? [];

    const matches: MemNode[] = [];

    for (const id of ids) {
      const node = this.nodes.get(this.nodeKey(scope.tenantId, id));

      if (!node) {
        continue;
      }

      if (!nodeMatchesTagFilter(node, tags)) {
        continue;
      }

      matches.push(node);
    }

    matches.sort(byUpdatedAtDesc);
    return matches.slice(0, limit);

  }

  /**
   * Vector nearest-neighbor scan over one tenant/user/space partition.
   *
   * @param scope - Tenant + user + space partition to scan.
   * @param embedding - Query vector. Must be a finite numeric array of length
   *   at least {@link MIN_VECTOR_LENGTH}.
   * @param options - Optional `limit` (default {@link DEFAULT_LIST_LIMIT},
   *   floored at 1) and `tagsFilter`.
   * @returns Up to `limit` nodes whose stored embedding has the highest
   *   cosine similarity to `embedding`, ties broken by node id ascending.
   *
   * Invariants:
   *
   * - Returns an empty array when the partition is empty, the query
   *   embedding is unusable, or no candidates expose a finite embedding.
   * - Candidates with a degenerate cosine score (`<= COSINE_MISS` or NaN)
   *   are skipped rather than ranked at the bottom.
   */
  async listNodesByEmbedding(
    scope: MemSpaceKey,
    embedding: number[],
    options?: VectorSearchOptions,
  ): Promise<MemNode[]> {

    const spaceKey = spaceIndexKey(
      scope.tenantId,
      scope.userId,
      scope.spaceName,
    );
    const ids = this.spaceIndex.get(spaceKey);

    if (!ids ||
        ids.size === 0 ||
        !Array.isArray(embedding) ||
        embedding.length < MIN_VECTOR_LENGTH) {
      return [];
    }

    const tags = options?.tagsFilter ?? [];
    const limit = Math.max(1, options?.limit ?? DEFAULT_LIST_LIMIT);

    const rows: Array<{ node: MemNode; score: number }> = [];

    for (const id of ids) {
      const node = this.nodes.get(this.nodeKey(scope.tenantId, id));

      if (!node) {
        continue;
      }

      if (!nodeMatchesTagFilter(node, tags)) {
        continue;
      }

      const vec = readNodeEmbedding(node);

      if (!vec) {
        continue;
      }

      const score = cosineSimilarity(embedding, vec);

      if (!Number.isFinite(score) || score <= COSINE_MISS) {
        continue;
      }

      rows.push({ node, score });
    }

    rows.sort(byScoreDescThenIdAsc);
    return rows.slice(0, limit).map((r) => r.node);

  }

  /**
   * Removes a node and prunes any links that reference it on either side.
   * No-op when the node does not exist.
   *
   * @param tenantId - Tenant boundary for the removal.
   * @param nodeId - Identifier of the node to remove.
   *
   * Invariants:
   *
   * - Only links inside the same `tenantId` are inspected; cross-tenant
   *   buckets are skipped for both correctness and performance.
   * - Both space and user membership indexes are updated to drop `nodeId`.
   */
  async deleteNode(
    tenantId: string,
    nodeId: string,
  ): Promise<void> {

    const primaryKey = this.nodeKey(tenantId, nodeId);
    const node = this.nodes.get(primaryKey);

    if (!node) {
      return;
    }

    const tenantPrefix = `${tenantId}${KEY_SEPARATOR}`;

    for (const [k, list] of [...this.linksByFrom.entries()]) {
      if (!k.startsWith(tenantPrefix)) {
        continue;
      }

      const next = list.filter(
        (l) => l.fromNodeId !== nodeId && l.toNodeId !== nodeId,
      );

      if (next.length === list.length) {
        continue;
      }

      if (next.length === 0) {
        this.linksByFrom.delete(k);
      } else {
        this.linksByFrom.set(k, next);
      }
    }

    this.nodes.delete(primaryKey);
    this.spaceIndex
      .get(spaceIndexKey(tenantId, node.userId, node.spaceName))
      ?.delete(nodeId);
    this.userIndex
      .get(this.userKey(tenantId, node.userId))
      ?.delete(nodeId);

  }

  /**
   * Removes every node owned by `tenantId` + `userId` and returns the count
   * of nodes deleted.
   *
   * @param tenantId - Tenant boundary for the bulk deletion.
   * @param userId - End-user memory compartment to clear.
   * @returns Number of nodes that were deleted.
   *
   * Invariants:
   *
   * - Iterates a snapshot of node ids so concurrent index mutations during
   *   {@link deleteNode} do not skip entries.
   */
  async deleteAllForUser(
    tenantId: string,
    userId: string,
  ): Promise<number> {

    const ids = this.userIndex.get(this.userKey(tenantId, userId));

    if (!ids) {
      return 0;
    }

    let deleted = 0;

    for (const id of [...ids]) {
      await this.deleteNode(tenantId, id);
      deleted += 1;
    }

    return deleted;

  }

  /**
   * Inserts or replaces a link in the outgoing-link bucket of its source
   * node. Replacement is keyed by `link.id` so re-upserting an existing
   * link updates its fields in place.
   *
   * @param link - Fully-validated `MemLink` to persist.
   */
  async upsertLink(link: MemLink): Promise<void> {
    const key = `${link.tenantId}${KEY_SEPARATOR}${link.fromNodeId}`;
    const existing = this.linksByFrom.get(key) ?? [];
    const next = existing.filter((l) => l.id !== link.id);
    next.push(link);
    this.linksByFrom.set(key, next);
  }

  /**
   * Loads a link by its tenant-scoped id by scanning every outgoing bucket.
   *
   * @param tenantId - Tenant boundary for the lookup.
   * @param linkId - Identifier of the link to load.
   * @returns The matching link, or `null` when no record exists.
   *
   * Invariants:
   *
   * - O(n) over total link buckets; intended only for the in-memory variant
   *   used in tests. The Redis variant uses a direct id index instead.
   */
  async getLink(
    tenantId: string,
    linkId: string,
  ): Promise<MemLink | null> {

    for (const list of this.linksByFrom.values()) {
      const found = list.find(
        (l) => l.id === linkId && l.tenantId === tenantId,
      );

      if (found) {
        return found;
      }
    }

    return null;

  }

  /**
   * Removes a link by its tenant-scoped id. No-op when the link does not
   * exist. Returns after the first matching bucket is updated.
   *
   * @param tenantId - Tenant boundary for the removal.
   * @param linkId - Identifier of the link to remove.
   */
  async deleteLink(
    tenantId: string,
    linkId: string,
  ): Promise<void> {

    const tenantPrefix = `${tenantId}${KEY_SEPARATOR}`;

    for (const [k, list] of [...this.linksByFrom.entries()]) {
      if (!k.startsWith(tenantPrefix)) {
        continue;
      }

      const next = list.filter((l) => l.id !== linkId);

      if (next.length === list.length) {
        continue;
      }

      if (next.length === 0) {
        this.linksByFrom.delete(k);
      } else {
        this.linksByFrom.set(k, next);
      }

      return;
    }

  }

  /**
   * Returns a defensive copy of the outgoing-link bucket for `fromNodeId`.
   *
   * @param tenantId - Tenant boundary for the lookup.
   * @param fromNodeId - Source-side node identifier.
   * @returns A new array (safe for callers to mutate) of matching links.
   */
  async listLinksFrom(
    tenantId: string,
    fromNodeId: string,
  ): Promise<MemLink[]> {
    const key = `${tenantId}${KEY_SEPARATOR}${fromNodeId}`;
    return [...(this.linksByFrom.get(key) ?? [])];
  }

  /**
   * Returns every link whose `toNodeId` matches, scoped to one tenant.
   *
   * @param tenantId - Tenant boundary for the lookup.
   * @param toNodeId - Target-side node identifier.
   * @returns Newly-allocated array of matching links (no shared refs).
   *
   * Invariants:
   *
   * - O(n) over total links; appropriate only for the in-memory variant.
   */
  async listLinksTo(
    tenantId: string,
    toNodeId: string,
  ): Promise<MemLink[]> {

    const matches: MemLink[] = [];

    for (const list of this.linksByFrom.values()) {
      for (const l of list) {
        if (l.tenantId === tenantId && l.toNodeId === toNodeId) {
          matches.push(l);
        }
      }
    }

    return matches;

  }

}
