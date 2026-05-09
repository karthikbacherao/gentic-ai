import { type MemLink, type MemLinkCreateInput, type MemNode, type MemNodeCreateInput, memLinkCreateSchema, memNodeCreateSchema } from './schema';
import { type MemGraphRepository } from './repository';
import { type MemPolicyGuard } from './policy';
import { type MemSpaceResolver } from './space-resolver';
import { mintMemLink } from './mint-link';
import { mintMemNode } from './mint-node';
import { DEFAULT_MEM_GRAPH_SCHEMA } from './mem-graph.schema';
import { DEFAULT_REINFORCEMENT_CAP, applyReinforcementDelta, applySuppressForRetrieval } from './node-mutations';
import { type GraphRetrievalResult, graphRetrieval } from './retrieval/graph';
import { type RetrievalExplainability, keyedRetrieval } from './retrieval/keyed';
import { MEM_NODE_EMBEDDING_ATTRIBUTE, type QnaRetrievalResult, qnaRetrieval } from './retrieval/qna';
import { embeddingBucketProbeTagsFromVector, embeddingBucketTagFromVector } from './managed-embedding';
import { DEFAULT_RETRIEVAL_RANK_WEIGHTS } from './scoring/retrieval-rank';
import { parseMemWorkflowEvent } from './workflow-events';
import { z } from 'zod';

export type MemServiceContext = {
  tenantId: string;
  actorType: 'external_api' | 'agent_runtime' | 'workflow' | 'operator';
  scopes?: string[];
  traceId?: string;
};

export type MemServiceDeps = {
  repo: MemGraphRepository;
  policy: MemPolicyGuard;
  spaces: MemSpaceResolver;
  embeddingProvider?: (text: string) => Promise<number[] | undefined>;
  rerankProvider?: (query: string, nodes: MemNode[]) => Promise<MemNode[]>;
};

export class MemServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'MemServiceError';
  }
}

export class MemServiceValidationError extends MemServiceError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('MEM_VALIDATION_ERROR', message, details);
    this.name = 'MemServiceValidationError';
  }
}

export class MemServiceNotFoundError extends MemServiceError {
  constructor(resource: string, details?: Record<string, unknown>) {
    super('MEM_NOT_FOUND', `${resource} not found`, details);
    this.name = 'MemServiceNotFoundError';
  }
}

export const memRankWeightsSchema = z
  .object({
    relevance: z.number().optional(),
    recency: z.number().optional(),
    reinforcement: z.number().optional(),
    quality: z.number().optional(),
    suppressionPenalty: z.number().optional(),
  })
  .optional();

export const memQueryInputSchema = z
  .object({
    mode: z.enum(['keyed', 'graph', 'qna', 'graph_semantic']).optional().default('keyed'),
    userId: z.string().min(1),
    spaceName: z.string().min(1),
    query: z.string().optional(),
    queryEmbedding: z.array(z.number().finite()).min(2).optional(),
    semanticWeight: z.number().min(0).max(1).optional(),
    seedNodeIds: z.array(z.string().uuid()).max(32).optional(),
    depth: z.number().int().min(1).max(6).optional(),
    maxFanoutPerHop: z.number().int().min(1).max(50).optional(),
    tagsFilter: z.array(z.string()).optional(),
    limit: z.number().int().positive().max(500).optional(),
    rankWeights: memRankWeightsSchema,
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'graph' && (!data.seedNodeIds || data.seedNodeIds.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'seedNodeIds (non-empty array) required when mode is graph',
        path: ['seedNodeIds'],
      });
    }
    if (data.mode === 'qna') {
      const qOk = !!(data.query && data.query.trim());
      const embOk = !!(data.queryEmbedding && data.queryEmbedding.length >= 2);
      if (!qOk && !embOk) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'qna mode requires non-empty query and/or queryEmbedding (finite number array length >= 2)',
          path: ['query'],
        });
      }
    }
    if (data.mode === 'graph_semantic') {
      const qOk = !!(data.query && data.query.trim());
      const embOk = !!(data.queryEmbedding && data.queryEmbedding.length >= 2);
      if (!qOk && !embOk) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'graph_semantic mode requires non-empty query and/or queryEmbedding',
          path: ['query'],
        });
      }
    }
  });

export type MemQueryRequest = z.infer<typeof memQueryInputSchema>;
export type MemQueryInput = MemQueryRequest;

export const memReinforceInputSchema = z.object({
  nodeId: z.string().uuid(),
  delta: z.number().positive().max(10).optional(),
  cap: z.number().positive().max(50).optional(),
});

export type MemReinforceInput = z.infer<typeof memReinforceInputSchema>;

export const memSuppressInputSchema = z.object({
  nodeId: z.string().uuid(),
  suppressionScore: z.number().optional(),
  suppressUntil: z.union([z.string().datetime(), z.null()]).optional(),
  tag: z.string().optional(),
});

export type MemSuppressInput = z.infer<typeof memSuppressInputSchema>;

type KeyedResult = { nodes: MemNode[]; explainability: RetrievalExplainability };

const DERIVED_NODE_TYPES = new Set(['distilled_fact', 'collective_fact', 'reinforcement_rollup', 'link_projection']);
const CONVERSATION_SUMMARY_SPACE = 'conversation:summary';
const CONVERSATION_DISTILLED_SPACE = 'conversation:distilled';
const PROFILE_PREFERENCES_SPACE = 'profile:preferences';
const suppressionPropagationSeen = new Map<string, number>();
const SUPPRESSION_PROPAGATION_TTL_MS = 10 * 60 * 1000;

function asString(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function truncate(s: string, maxLen: number): string {
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(0, maxLen - 1))}...`;
}

function anonymizeText(s: string): string {
  return s.replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g, '[redacted]');
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?]\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
}

function extractPreferences(sentences: string[]): string[] {
  return sentences.filter((s) => /\b(prefers?|likes?|wants?|needs?|requires?|priority|avoid|constraint)\b/i.test(s));
}

function extractInsights(sentences: string[]): string[] {
  return sentences.filter((s) => /\b(because|therefore|so that|risk|insight|pattern|trend|goal|concern)\b/i.test(s));
}

function extractFacts(sentences: string[]): string[] {
  return sentences.filter((s) => /\b(is|are|has|have|uses|operates|needs|requires)\b/i.test(s) || /\d/.test(s));
}

function shouldPropagateSuppression(tenantId: string, nodeId: string): boolean {
  const now = Date.now();
  const key = `${tenantId}:${nodeId}`;
  const prev = suppressionPropagationSeen.get(key);
  if (prev !== undefined && now - prev < SUPPRESSION_PROPAGATION_TTL_MS) return false;
  suppressionPropagationSeen.set(key, now);
  return true;
}

function resolveRetrievalSpaces(spaceName: string): string[] {
  const s = DEFAULT_MEM_GRAPH_SCHEMA.spaces.find((x) => x.spaceName === spaceName);
  if (!s) return [spaceName];
  const out = new Set<string>();
  for (const d of s.onNodeAdded.distillations) out.add(d.targetSpaceName);
  for (const d of s.onNodeAdded.derivations) out.add(d.targetSpaceName);
  if (out.size === 0) out.add(spaceName);
  return [...out];
}

function mergeQnaResults(results: QnaRetrievalResult[], limit: number): QnaRetrievalResult {
  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) if (!byId.has(n.id)) byId.set(n.id, n);
  }
  const nodes = [...byId.values()].slice(0, limit);
  const first = results[0];
  return {
    nodes,
    explainability: {
      mode: 'qna',
      seedScopes: results.flatMap((r) => r.explainability.seedScopes),
      matchedIds: nodes.map((n) => n.id),
      suppressedSkips: results.reduce((acc, r) => acc + r.explainability.suppressedSkips, 0),
      queryCharLength: first?.explainability.queryCharLength ?? 0,
      termCount: first?.explainability.termCount ?? 0,
      rankingSignal: first?.explainability.rankingSignal ?? 'lexical',
    },
  };
}

function mergeKeyedResults(results: KeyedResult[], limit: number): KeyedResult {
  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) if (!byId.has(n.id)) byId.set(n.id, n);
  }
  const nodes = [...byId.values()].slice(0, limit);
  return {
    nodes,
    explainability: {
      mode: 'keyed',
      seedScopes: results.flatMap((r) => r.explainability.seedScopes),
      matchedIds: nodes.map((n) => n.id),
      suppressedSkips: results.reduce((acc, r) => acc + r.explainability.suppressedSkips, 0),
    },
  };
}

function mergeGraphResults(results: GraphRetrievalResult[], limit: number): GraphRetrievalResult {
  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) if (!byId.has(n.id)) byId.set(n.id, n);
  }
  const nodes = [...byId.values()].slice(0, limit);
  return {
    nodes,
    explainability: {
      mode: 'graph',
      seedScopes: results.flatMap((r) => r.explainability.seedScopes),
      seedNodeIds: [...new Set(results.flatMap((r) => r.explainability.seedNodeIds))],
      traversedEdgeCount: results.reduce((acc, r) => acc + r.explainability.traversedEdgeCount, 0),
      matchedIds: nodes.map((n) => n.id),
      suppressedSkips: results.reduce((acc, r) => acc + r.explainability.suppressedSkips, 0),
      depthCap: Math.max(...results.map((r) => r.explainability.depthCap), 1),
      maxFanoutPerHop: Math.max(...results.map((r) => r.explainability.maxFanoutPerHop), 1),
    },
  };
}

export class MemService {
  constructor(private readonly deps: MemServiceDeps) {}

  async addNode(ctx: MemServiceContext, input: MemNodeCreateInput): Promise<{ node: MemNode }> {
    const parsed = memNodeCreateSchema.parse(input);
    this.deps.spaces.assertSpaceAllowed(parsed.spaceName, ctx.tenantId, {});
    this.deps.policy.ensureSpaceAccess(
      { tenantId: ctx.tenantId, userId: parsed.userId, spaceName: parsed.spaceName },
      {},
      'write',
    );
    const node = mintMemNode(ctx.tenantId, parsed);
    const rawText = node.content.text ?? node.content.summary ?? '';
    if (rawText.trim() && this.deps.embeddingProvider) {
      const emb = await this.deps.embeddingProvider(rawText);
      if (emb && emb.length > 1) {
        const attrs = (node.content.attributes ?? {}) as Record<string, unknown>;
        attrs[MEM_NODE_EMBEDDING_ATTRIBUTE] = emb;
        node.content.attributes = attrs;
        const bucketTag = embeddingBucketTagFromVector(emb);
        if (!node.tags.includes(bucketTag)) node.tags = [...node.tags, bucketTag];
      }
    }
    await this.deps.repo.upsertNode(node);
    return { node };
  }

  async linkUpsert(ctx: MemServiceContext, input: MemLinkCreateInput): Promise<{ link: MemLink; fromNode: MemNode; toNode: MemNode }> {
    const parsed = memLinkCreateSchema.parse(input);
    if (parsed.fromNodeId === parsed.toNodeId) {
      throw new MemServiceValidationError('fromNodeId and toNodeId must differ');
    }
    const [fromNode, toNode] = await Promise.all([
      this.deps.repo.getNode(ctx.tenantId, parsed.fromNodeId),
      this.deps.repo.getNode(ctx.tenantId, parsed.toNodeId),
    ]);
    if (!fromNode || !toNode) throw new MemServiceNotFoundError('node', { fromNodeId: parsed.fromNodeId, toNodeId: parsed.toNodeId });
    if (fromNode.userId !== toNode.userId) {
      throw new MemServiceValidationError('Endpoints must belong to same userId');
    }
    this.deps.spaces.assertSpaceAllowed(fromNode.spaceName, ctx.tenantId, {});
    this.deps.spaces.assertSpaceAllowed(toNode.spaceName, ctx.tenantId, {});
    const link = mintMemLink(ctx.tenantId, parsed);
    await this.deps.repo.upsertLink(link);
    return { link, fromNode, toNode };
  }

  async reinforce(
    ctx: MemServiceContext,
    input: { nodeId: string; delta?: number; cap?: number },
  ): Promise<{ node: MemNode }> {
    const existing = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);
    if (!existing) throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    this.deps.spaces.assertSpaceAllowed(existing.spaceName, ctx.tenantId, {});
    const updated = applyReinforcementDelta(existing, input.delta ?? 0.25, input.cap ?? DEFAULT_REINFORCEMENT_CAP);
    await this.deps.repo.upsertNode(updated);
    return { node: updated };
  }

  async suppress(
    ctx: MemServiceContext,
    input: { nodeId: string; suppressionScore?: number; suppressUntil?: string | null; tag?: string },
  ): Promise<{ node: MemNode }> {
    const existing = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);
    if (!existing) throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    this.deps.spaces.assertSpaceAllowed(existing.spaceName, ctx.tenantId, {});
    const updated = applySuppressForRetrieval(existing, {
      suppressionScore: input.suppressionScore,
      suppressUntil: input.suppressUntil,
      tag: input.tag ?? 'workflow:suppressed_rest',
    });
    await this.deps.repo.upsertNode(updated);
    return { node: updated };
  }

  async query(ctx: MemServiceContext, input: MemQueryInput): Promise<unknown> {
    const mode = input.mode ?? 'keyed';
    const rankWeights = input.rankWeights ? { ...DEFAULT_RETRIEVAL_RANK_WEIGHTS, ...input.rankWeights } : undefined;
    const resolvedSpaces = resolveRetrievalSpaces(input.spaceName);

    if (mode === 'qna' || mode === 'graph_semantic') {
      const qnaQuery = input.query?.trim() ?? '';
      const qEmb = input.queryEmbedding ?? (qnaQuery && this.deps.embeddingProvider ? await this.deps.embeddingProvider(qnaQuery) : undefined);
      const semanticWants = input.semanticWeight === undefined ? true : input.semanticWeight > 0;
      const primaryVectorTags = qEmb && semanticWants ? embeddingBucketProbeTagsFromVector(qEmb, 6) : null;
      const tagsFilter = input.tagsFilter ?? undefined;

      if (mode === 'qna') {
        const perSpace = await Promise.all(
          resolvedSpaces.map((spaceName) =>
            qnaRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
              tenantId: ctx.tenantId,
              userId: input.userId,
              spaceName,
              query: qnaQuery,
              queryEmbedding: qEmb,
              semanticWeight: input.semanticWeight,
              limit: input.limit ?? 50,
              rankWeights,
              tagsFilter,
            }),
          ),
        );
        const lexicalBackfill =
          primaryVectorTags && !input.tagsFilter
            ? await Promise.all(
                resolvedSpaces.map((spaceName) =>
                  qnaRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
                    tenantId: ctx.tenantId,
                    userId: input.userId,
                    spaceName,
                    query: qnaQuery,
                    queryEmbedding: qEmb,
                    semanticWeight: input.semanticWeight,
                    limit: input.limit ?? 50,
                    rankWeights,
                    tagsFilter: undefined,
                  }),
                ),
              )
            : [];
        const merged = mergeQnaResults([...perSpace, ...lexicalBackfill], input.limit ?? 50);
        const nodes = this.deps.rerankProvider ? await this.deps.rerankProvider(qnaQuery, merged.nodes) : merged.nodes;
        return { nodes, explainability: merged.explainability };
      }

      const seedsLimit = Math.min(20, input.limit ?? 50);
      const perSpaceSeeds = await Promise.all(
        resolvedSpaces.map((spaceName) =>
          qnaRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
            tenantId: ctx.tenantId,
            userId: input.userId,
            spaceName,
            query: qnaQuery,
            queryEmbedding: qEmb,
            semanticWeight: input.semanticWeight,
            limit: seedsLimit,
            rankWeights,
            tagsFilter,
          }),
        ),
      );
      const seedResult = mergeQnaResults(perSpaceSeeds, seedsLimit);
      const graphResult = await graphRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
        tenantId: ctx.tenantId,
        userId: input.userId,
        spaceName: resolvedSpaces[0] ?? input.spaceName,
        seedNodeIds: seedResult.nodes.map((n) => n.id),
        depth: input.depth ?? 2,
        maxFanoutPerHop: input.maxFanoutPerHop ?? 20,
        limit: input.limit ?? 100,
        rankWeights,
        tagsFilter,
      });
      const byId = new Map<string, MemNode>();
      for (const n of [...seedResult.nodes, ...graphResult.nodes]) if (!byId.has(n.id)) byId.set(n.id, n);
      const merged = [...byId.values()].slice(0, input.limit ?? 100);
      const nodes = this.deps.rerankProvider ? await this.deps.rerankProvider(qnaQuery, merged) : merged;
      return { nodes, explainability: { mode: 'graph_semantic', qna: seedResult.explainability, graph: graphResult.explainability } };
    }

    if (mode === 'graph') {
      const perSpace = await Promise.all(
        resolvedSpaces.map((spaceName) =>
          graphRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
            tenantId: ctx.tenantId,
            userId: input.userId,
            spaceName,
            seedNodeIds: input.seedNodeIds ?? [],
            depth: input.depth ?? 2,
            maxFanoutPerHop: input.maxFanoutPerHop ?? 20,
            limit: input.limit ?? 100,
            rankWeights,
            tagsFilter: input.tagsFilter,
          }),
        ),
      );
      return mergeGraphResults(perSpace, input.limit ?? 100);
    }

    const perSpace = await Promise.all(
      resolvedSpaces.map((spaceName) =>
        keyedRetrieval(this.deps.repo, this.deps.policy, this.deps.spaces, {
          tenantId: ctx.tenantId,
          userId: input.userId,
          spaceName,
          tagsFilter: input.tagsFilter,
          limit: input.limit,
          rankWeights,
        }),
      ),
    );
    return mergeKeyedResults(perSpace, input.limit ?? 100);
  }

  async getNode(ctx: MemServiceContext, nodeId: string): Promise<{ node: MemNode }> {
    const node = await this.deps.repo.getNode(ctx.tenantId, nodeId);
    if (!node) throw new MemServiceNotFoundError('node', { nodeId });
    return { node };
  }

  async listNodeLinks(
    ctx: MemServiceContext,
    input: { nodeId: string; direction?: 'incoming' | 'outgoing' },
  ): Promise<{ nodeId: string; direction: 'incoming' | 'outgoing'; links: MemLink[] }> {
    const direction = input.direction ?? 'outgoing';
    if (direction !== 'incoming' && direction !== 'outgoing') {
      throw new MemServiceValidationError('direction must be incoming or outgoing');
    }
    const node = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);
    if (!node) throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    const links =
      direction === 'incoming'
        ? await this.deps.repo.listLinksTo(ctx.tenantId, input.nodeId)
        : await this.deps.repo.listLinksFrom(ctx.tenantId, input.nodeId);
    return { nodeId: input.nodeId, direction, links };
  }

  async deleteLink(
    ctx: MemServiceContext,
    linkId: string,
  ): Promise<{ linkId: string; link: MemLink; userId: string; fromSpaceName: string; toSpaceName: string }> {
    const existing = await this.deps.repo.getLink(ctx.tenantId, linkId);
    if (!existing) throw new MemServiceNotFoundError('link', { linkId });
    const [fromNode, toNode] = await Promise.all([
      this.deps.repo.getNode(ctx.tenantId, existing.fromNodeId),
      this.deps.repo.getNode(ctx.tenantId, existing.toNodeId),
    ]);
    const userId = fromNode?.userId ?? toNode?.userId ?? '';
    const fromSpaceName = fromNode?.spaceName ?? '';
    const toSpaceName = toNode?.spaceName ?? '';
    await this.deps.repo.deleteLink(ctx.tenantId, linkId);
    return { linkId, link: existing, userId, fromSpaceName, toSpaceName };
  }

  async deleteAllForUser(ctx: MemServiceContext, userId: string): Promise<{ deletedNodes: number }> {
    if (!userId.trim()) throw new MemServiceValidationError('Invalid userId');
    const deletedNodes = await this.deps.repo.deleteAllForUser(ctx.tenantId, userId);
    return { deletedNodes };
  }

  async processWorkflowEvent(
    ctx: MemServiceContext,
    event: unknown,
  ): Promise<{ handled: boolean; created?: string[] }> {
    const parsed = parseMemWorkflowEvent(event);
    if (!parsed) return { handled: false };
    if (parsed.tenantId !== ctx.tenantId) return { handled: false };

    if (parsed.eventType === 'mem.node.added') {
      if (DERIVED_NODE_TYPES.has(parsed.nodeType)) return { handled: true };
      const n = await this.deps.repo.getNode(ctx.tenantId, parsed.nodeId);
      if (!n) return { handled: false };
      const originalText = asString(n.content?.text) ?? asString(n.content?.summary) ?? '';
      if (!originalText) return { handled: false };
      const created: string[] = [];
      const provenance = [`mem-service:workflow:${ctx.traceId ?? 'unknown'}`];
      const sentences = splitSentences(originalText);
      const isConversationSummarySpace = parsed.spaceName === CONVERSATION_SUMMARY_SPACE;

      if (isConversationSummarySpace) {
        for (const f of extractFacts(sentences).slice(0, 8)) {
          const fact = await this.addNode(ctx, {
            userId: parsed.userId,
            spaceName: CONVERSATION_DISTILLED_SPACE,
            nodeType: 'distilled_fact',
            content: { text: truncate(f, 220) },
            tags: ['async:distillation', 'extraction:fact'],
            source: { type: 'async-conversation-summary', provenance },
          });
          created.push('distilled_fact');
          await this.linkUpsert(ctx, { fromNodeId: parsed.nodeId, toNodeId: fact.node.id, relationType: 'derived_from', weight: 0.9 });
        }
        for (const p of extractPreferences(sentences).slice(0, 6)) {
          const pref = await this.addNode(ctx, {
            userId: parsed.userId,
            spaceName: PROFILE_PREFERENCES_SPACE,
            nodeType: 'preference',
            content: { text: truncate(p, 220) },
            tags: ['async:distillation', 'extraction:preference', 'pref'],
            source: { type: 'async-conversation-summary', provenance },
          });
          created.push('preference');
          await this.linkUpsert(ctx, { fromNodeId: parsed.nodeId, toNodeId: pref.node.id, relationType: 'derived_from', weight: 0.9 });
        }
      }

      const distilled = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: isConversationSummarySpace ? CONVERSATION_DISTILLED_SPACE : parsed.spaceName,
        nodeType: 'distilled_fact',
        content: { text: truncate(`DISTILLED: ${originalText}`, 220) },
        tags: ['async:distillation'],
        source: { type: 'async-processor', provenance },
      });
      created.push('distilled_fact');
      await this.linkUpsert(ctx, { fromNodeId: parsed.nodeId, toNodeId: distilled.node.id, relationType: 'derived_from', weight: 0.9 });

      await this.addNode(ctx, {
        userId: 'collective',
        spaceName: 'workspace:general',
        nodeType: 'collective_fact',
        content: { text: truncate(`COLLECTIVE: ${anonymizeText(originalText)}`, 220) },
        tags: ['async:collective'],
        source: { type: 'async-processor', provenance },
      });
      created.push('collective_fact');

      return { handled: true, created };
    }

    if (parsed.eventType === 'mem.link.upserted') {
      const projection = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: parsed.fromSpaceName,
        nodeType: 'link_projection',
        content: { text: truncate(`LINK ${parsed.relationType}: ${parsed.fromNodeId} -> ${parsed.toNodeId}`, 220) },
        tags: ['async:link_projection', `relation:${parsed.relationType}`],
        source: { type: 'async-link-processor', provenance: [`link:${parsed.linkId}`] },
      });
      await this.linkUpsert(ctx, { fromNodeId: parsed.fromNodeId, toNodeId: projection.node.id, relationType: 'projects_to', weight: 0.6 });
      await this.linkUpsert(ctx, { fromNodeId: parsed.toNodeId, toNodeId: projection.node.id, relationType: 'projects_to', weight: 0.6 });
      await this.reinforce(ctx, { nodeId: parsed.fromNodeId, delta: 0.08 });
      await this.reinforce(ctx, { nodeId: parsed.toNodeId, delta: 0.08 });
      return { handled: true, created: ['link_projection'] };
    }

    if (parsed.eventType === 'mem.link.deleted') {
      await this.suppress(ctx, { nodeId: parsed.fromNodeId, suppressionScore: 0.15, tag: 'workflow:suppress_propagation' });
      await this.suppress(ctx, { nodeId: parsed.toNodeId, suppressionScore: 0.15, tag: 'workflow:suppress_propagation' });
      return { handled: true };
    }

    if (parsed.eventType === 'mem.node.updated') {
      if (parsed.reason === 'reinforce') {
        const [out, inc] = await Promise.all([
          this.deps.repo.listLinksFrom(ctx.tenantId, parsed.nodeId),
          this.deps.repo.listLinksTo(ctx.tenantId, parsed.nodeId),
        ]);
        const neighbors = new Set<string>();
        for (const l of [...out, ...inc]) {
          if (l.fromNodeId === parsed.nodeId) neighbors.add(l.toNodeId);
          if (l.toNodeId === parsed.nodeId) neighbors.add(l.fromNodeId);
        }
        for (const nid of neighbors) await this.reinforce(ctx, { nodeId: nid, delta: 0.05 });
        return { handled: true };
      }
      if (parsed.reason === 'suppress') {
        if (!shouldPropagateSuppression(ctx.tenantId, parsed.nodeId)) return { handled: true };
        const [out, inc] = await Promise.all([
          this.deps.repo.listLinksFrom(ctx.tenantId, parsed.nodeId),
          this.deps.repo.listLinksTo(ctx.tenantId, parsed.nodeId),
        ]);
        const neighbors = new Set<string>();
        for (const l of [...out, ...inc]) {
          if (l.fromNodeId === parsed.nodeId) neighbors.add(l.toNodeId);
          if (l.toNodeId === parsed.nodeId) neighbors.add(l.fromNodeId);
        }
        for (const nid of neighbors) {
          await this.suppress(ctx, {
            nodeId: nid,
            suppressionScore: Math.min(0.95, parsed.scores.suppression * 0.85),
            suppressUntil: parsed.suppressUntil ?? null,
            tag: 'workflow:suppress_propagation',
          });
        }
        return { handled: true };
      }
    }
    return { handled: false };
  }
}
