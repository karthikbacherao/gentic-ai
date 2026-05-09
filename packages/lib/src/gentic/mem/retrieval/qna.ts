import type { MemGraphRepository } from '../repository';
import type { MemCaller, MemPolicyGuard } from '../policy';
import type { MemSpaceKey } from '../partition';
import type { MemSpaceResolver } from '../space-resolver';
import type { MemNode } from '../schema';
import { isHiddenByRetrievalSuppression } from '../node-mutations';
import { retrievalRankScore, type RetrievalRankWeights } from '../scoring/retrieval-rank';

/**
 * Stored on **`MemNode.content.attributes[MEM_NODE_EMBEDDING_ATTRIBUTE]`** as a **`number[]`** (same dims as **`queryEmbedding`**).
 * Produced by upstream encoders / ingest jobs; **`apps/agent-mem`** does **not** call remote embedding APIs in Phase 1.
 */
export const MEM_NODE_EMBEDDING_ATTRIBUTE = 'memEmbedding' as const;

export type QnaRetrievalParams = MemSpaceKey & {
  /** Natural-language fragment — lexical overlap uses text, summary, and tags. Omit or blank when ranking by embedding only. */
  query?: string;
  /**
   * Optional query-side vector (**same dimension** as stored node embeddings).
   * When set and at least one candidate exposes **`MEM_NODE_EMBEDDING_ATTRIBUTE`**, ranks by a **weighted blend** of cosine-based score and lexical score (**`semanticWeight`**).
   */
  queryEmbedding?: number[];
  /**
   * **0–1** share for semantic (cosine) vs lexical when hybrid applies. Defaults **0.5** when **`queryEmbedding`** is used against a nonempty embedded corpus.
   */
  semanticWeight?: number;
  limit?: number;
  tagsFilter?: string[];
  rankWeights?: RetrievalRankWeights;
};

export type QnaRetrievalExplainability = {
  mode: 'qna';
  seedScopes: MemSpaceKey[];
  matchedIds: string[];
  suppressedSkips: number;
  queryCharLength: number;
  termCount: number;
  rankingSignal: 'lexical' | 'hybrid_semantic_lexical';
  queryEmbeddingDims?: number;
  /** Effective semantic weight (**0** when hybrid does not activate). */
  semanticBlendWeight?: number;
  /** Candidates scanned that carried a usable **`memEmbedding`** (matching dims). */
  nodesWithStoredEmbedding?: number;
};

export type QnaRetrievalResult = {
  nodes: MemNode[];
  explainability: QnaRetrievalExplainability;
};

function normalizeQuery(q: string): { phrase: string; terms: string[] } {
  const phrase = q.trim().replace(/\s+/g, ' ').toLowerCase();
  const terms = [...new Set(phrase.split(/[^a-z0-9]+/i).filter((t) => t.length >= 2))];
  return { phrase, terms };
}

/** Phase 1 lexical heuristic (standalone or hybrid with embedding blend). */
export function lexicalQnaOverlapScore(node: MemNode, phrase: string, terms: string[]): number {
  const hay = `${node.content.text ?? ''} ${node.content.summary ?? ''} ${node.tags.join(' ')}`.toLowerCase();
  if (!hay.trim()) return 0;
  let score = 0;
  if (phrase.length >= 3 && hay.includes(phrase)) {
    score += Math.min(80, phrase.length * 4);
  }
  for (const term of terms) {
    const t = term.toLowerCase();
    if (!t) continue;
    if (!hay.includes(t)) continue;
    score += Math.min(24, 6 + Math.min(t.length, 14));
  }
  return score;
}

function sanitizeFiniteEmbedding(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const out: number[] = [];
  for (const x of raw) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return null;
    out.push(x);
  }
  return out;
}

function embeddingFromAttributes(node: MemNode): number[] | null {
  const attrs = node.content.attributes as Record<string, unknown> | undefined;
  if (!attrs || typeof attrs !== 'object') return null;
  return sanitizeFiniteEmbedding(attrs[MEM_NODE_EMBEDDING_ATTRIBUTE]);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 2) return 0;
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
  return d > 1e-12 ? dot / d : 0;
}

/** Maps cosine **`[-1,1]`** to **`[0,100]`** for blending with lexical (same scale via **`Math.min(100, lex)`**). */
function semanticNorm(cos: number): number {
  return ((cos + 1) / 2) * 100;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/**
 * Vector-candidate + bounded scan + lexical and/or cosine blend + composite retrieval rank tie-break.
 * Does **not** call external embedding endpoints — callers supply **`queryEmbedding`** and optional stored **`memEmbedding`** on nodes.
 */
export async function qnaRetrieval(
  repo: MemGraphRepository,
  policy: MemPolicyGuard,
  spaces: MemSpaceResolver,
  params: QnaRetrievalParams,
  caller?: MemCaller,
): Promise<QnaRetrievalResult> {
  const scope: MemSpaceKey = {
    tenantId: params.tenantId,
    userId: params.userId,
    spaceName: params.spaceName,
  };
  policy.ensureSpaceAccess(scope, caller, 'read');
  spaces.assertSpaceAllowed(params.spaceName, params.tenantId, caller ?? {});

  const want = Math.min(500, Math.max(1, params.limit ?? 50));
  const fetchBudget = Math.min(2500, want * 12 + 60);
  const recencyRaw = await repo.listNodesInSpace(scope, {
    limit: fetchBudget,
    tagsFilter: params.tagsFilter,
  });
  const qEmb =
    params.queryEmbedding !== undefined ? sanitizeFiniteEmbedding(params.queryEmbedding) : null;
  const vectorRaw =
    qEmb && qEmb.length >= 2
      ? await repo.listNodesByEmbedding(scope, qEmb, {
          limit: fetchBudget,
          tagsFilter: params.tagsFilter,
        })
      : [];
  const raw = (() => {
    const byId = new Map<string, MemNode>();
    for (const n of vectorRaw) byId.set(n.id, n);
    for (const n of recencyRaw) if (!byId.has(n.id)) byId.set(n.id, n);
    return [...byId.values()];
  })();

  const nowMs = Date.now();
  const suppressedSkips = raw.filter((n) => isHiddenByRetrievalSuppression(n, nowMs)).length;
  let candidates = raw.filter((n) => !isHiddenByRetrievalSuppression(n, nowMs));

  const queryStr = params.query ?? '';
  const { phrase, terms } = normalizeQuery(queryStr);

  const hasLexicalSignal = phrase.length >= 1;
  const hasSemanticInputs = !!qEmb;
  if (!hasLexicalSignal && !hasSemanticInputs) {
    candidates = [];
  }

  let nodesWithStoredEmbedding = 0;
  if (qEmb) {
    for (const n of candidates) {
      const emb = embeddingFromAttributes(n);
      if (emb && emb.length === qEmb.length) nodesWithStoredEmbedding += 1;
    }
  }

  let semanticBlendWeight = 0;
  let rankingSignal: QnaRetrievalExplainability['rankingSignal'] = 'lexical';
  if (qEmb && nodesWithStoredEmbedding > 0) {
    semanticBlendWeight = clamp01(params.semanticWeight ?? 0.5);
    rankingSignal = 'hybrid_semantic_lexical';
  }

  type Row = { node: MemNode; combined: number; lex: number; rank: number };
  const rows: Row[] = candidates.map((node) => {
    const lex = lexicalQnaOverlapScore(node, phrase, terms);
    const lexNorm = Math.min(100, lex);
    let semNorm = 0;
    if (qEmb) {
      const nodeEmb = embeddingFromAttributes(node);
      if (nodeEmb && nodeEmb.length === qEmb.length) {
        semNorm = semanticNorm(cosineSimilarity(qEmb, nodeEmb));
      }
    }
    const w = semanticBlendWeight;
    const combined = w * semNorm + (1 - w) * lexNorm;

    return {
      node,
      combined,
      lex,
      rank: retrievalRankScore(node, nowMs, params.rankWeights),
    };
  });

  rows.sort((a, b) => {
    if (b.combined !== a.combined) return b.combined - a.combined;
    if (b.rank !== a.rank) return b.rank - a.rank;
    return a.node.id.localeCompare(b.node.id);
  });

  const rankedNodes = rows.filter((r) => r.combined > 0).slice(0, want).map((r) => r.node);

  return {
    nodes: rankedNodes,
    explainability: {
      mode: 'qna',
      seedScopes: [scope],
      matchedIds: rankedNodes.map((n) => n.id),
      suppressedSkips,
      queryCharLength: queryStr.trim().length,
      termCount: terms.length,
      rankingSignal,
      ...(qEmb ? { queryEmbeddingDims: qEmb.length, nodesWithStoredEmbedding } : {}),
      ...(rankingSignal === 'hybrid_semantic_lexical' ? { semanticBlendWeight } : {}),
    },
  };
}

/** @deprecated Prefer **`qnaRetrieval`**; kept for callers that historically imported this name only. */
export const qnaRetrievalLexical = qnaRetrieval;
