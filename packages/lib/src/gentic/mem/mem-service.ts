import { type MemLink, type MemLinkCreateInput, type MemNode, type MemNodeCreateInput, memLinkCreateSchema, memNodeCreateSchema } from './schema';
import { type MemGraphRepository } from './repository';
import { type MemPolicyGuard } from './policy';
import { type MemSpaceResolver } from './space-resolver';
import { mintMemLink } from './mint-link';
import { mintMemNode } from './mint-node';
import {
  DEFAULT_MEM_GRAPH_SCHEMA,
  type MemGraphDerivationTrigger,
  type MemGraphDistillationTrigger,
  type MemGraphLlmTriggerConfig,
  type MemGraphSpaceOnNodeAdded,
} from './mem-graph.schema';
import { DEFAULT_REINFORCEMENT_CAP, applyReinforcementDelta, applySuppressForRetrieval } from './node-mutations';
import { type GraphRetrievalResult, graphRetrieval } from './retrieval/graph';
import { type RetrievalExplainability, keyedRetrieval } from './retrieval/keyed';
import { MEM_NODE_EMBEDDING_ATTRIBUTE, type QnaRetrievalResult, qnaRetrieval } from './retrieval/qna';
import { embeddingBucketProbeTagsFromVector, embeddingBucketTagFromVector } from './managed-embedding';
import { DEFAULT_RETRIEVAL_RANK_WEIGHTS } from './scoring/retrieval-rank';
import { parseMemWorkflowEvent, type MemAddedWorkflowEvent } from './workflow-events';
import type { MemWorkflowLlmProvider } from './workflow-llm-types';
import { z } from 'zod';

/**
 * Mem graph service: validated writes, retrieval modes (keyed / graph / QnA),
 * and async workflow processing for distillation and link side-effects.
 */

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
  workflowLlmProvider?: MemWorkflowLlmProvider;
};

/**
 * Base runtime error for MemService; carries a stable code and optional
 * structured details for logging and HTTP mapping.
 */
export class MemServiceError extends Error {
  /**
   * Builds a MemService-scoped error instance.
   *
   * @param code - Machine-readable error code (e.g. MEM_NOT_FOUND).
   * @param message - Human-readable explanation for operators.
   * @param details - Optional structured metadata (ids, scopes, etc.).
   */
  constructor(
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {

    super(message);
    this.name = 'MemServiceError';

  }
}

/**
 * Thrown when caller input or graph invariants fail validation.
 */
export class MemServiceValidationError extends MemServiceError {
  /**
   * Wraps a validation failure with the standard MEM_VALIDATION_ERROR code.
   *
   * @param message - Human-readable reason shown to callers.
   * @param details - Optional field-level or constraint metadata.
   */
  constructor(
    message: string,
    details?: Record<string, unknown>,
  ) {

    super('MEM_VALIDATION_ERROR', message, details);
    this.name = 'MemServiceValidationError';

  }
}

/**
 * Thrown when a referenced node, link, or similar resource does not exist.
 */
export class MemServiceNotFoundError extends MemServiceError {
  /**
   * Wraps a not-found failure with resource name embedded in the message.
   *
   * @param resource - Resource kind label (e.g. `node`, `link`).
   * @param details - Identifiers that pinpoint the missing record.
   */
  constructor(
    resource: string,
    details?: Record<string, unknown>,
  ) {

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

type LinkUpsertResult = { link: MemLink; fromNode: MemNode; toNode: MemNode };

type SingleNodeResult = { node: MemNode };

type ListLinksResult = {
  nodeId: string;
  direction: 'incoming' | 'outgoing';
  links: MemLink[];
};

type DeleteLinkResult = {
  linkId: string;
  link: MemLink;
  userId: string;
  fromSpaceName: string;
  toSpaceName: string;
};

type UserDeleteResult = { deletedNodes: number };

type WorkflowEventResult = { handled: boolean; created?: string[] };

const DERIVED_NODE_TYPES = new Set([
  'distilled_fact',
  'collective_fact',
  'reinforcement_rollup',
  'link_projection',
  'preference',
  'insight',
  'summary',
]);
const CONVERSATION_SUMMARY_SPACE = 'conversation:summary';

const DEFAULT_LLM_DISTILL_USER_TPL =
  'Extract terse memory lines (one fact per line). No preamble.\n\n{{sourceText}}';

const DEFAULT_LLM_DERIVE_USER_TPL =
  'Summarize key points for long-term memory in 2–4 sentences. No preamble.\n\n' +
    '{{sourceText}}';
const suppressionPropagationSeen = new Map<string, number>();
const SUPPRESSION_PROPAGATION_TTL_MS = 10 * 60 * 1000;

// --- Small string / sentence helpers (workflow distillation heuristics) ---

/**
 * Coerces unknown input to a non-empty trimmed string, or null when invalid.
 *
 * @param v - Arbitrary JSON or parsed value.
 * @returns Trimmed string when `v` is a non-blank string; otherwise null.
 */
function asString(v: unknown): string | null {

  return typeof v === 'string' && v.trim() ? v.trim() : null;

}

/**
 * Truncates prose for compact node payloads and logs.
 *
 * @param s - Source string (may be long).
 * @param maxLen - Maximum length including ellipsis when trimmed.
 * @returns Original string when short enough; otherwise truncated with `...`.
 */
function truncate(
  s: string,
  maxLen: number,
): string {

  if (s.length <= maxLen) {
    return s;
  }

  return `${s.slice(0, Math.max(0, maxLen - 1))}...`;

}

/**
 * Redacts capitalized multi-word spans that resemble proper names.
 *
 * @param s - Raw text (e.g. conversation summary body).
 * @returns Same string shape with name-like tokens replaced by `[redacted]`.
 */
function anonymizeText(s: string): string {

  return s.replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g, '[redacted]');

}

/**
 * Splits free text into coarse sentence candidates for heuristics.
 *
 * @param text - Long-form text (summary or turn blob).
 * @returns Non-empty sentence fragments meeting a minimum length threshold.
 */
function splitSentences(text: string): string[] {

  return text
    .split(/[.!?]\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

}

/**
 * Filters sentences that look like stated preferences or constraints.
 *
 * @param sentences - Candidate sentences from `splitSentences`.
 * @returns Subset matching preference-style vocabulary.
 */
function extractPreferences(sentences: string[]): string[] {

  return sentences.filter((s) =>
    /\b(prefers?|likes?|wants?|needs?|requires?|priority|avoid|constraint)\b/i.test(s),
  );

}

/**
 * Filters sentences that look like rationale, risk, or insight language.
 *
 * @param sentences - Candidate sentences from `splitSentences`.
 * @returns Subset matching insight-style vocabulary (reserved for future use).
 */
function extractInsights(sentences: string[]): string[] {

  return sentences.filter((s) =>
    /\b(because|therefore|so that|risk|insight|pattern|trend|goal|concern)\b/i.test(s),
  );

}

/**
 * Filters sentences that look like declarative facts or contain digits.
 *
 * @param sentences - Candidate sentences from `splitSentences`.
 * @returns Subset likely to carry factual content.
 */
function extractFacts(sentences: string[]): string[] {

  return sentences.filter(
    (s) => /\b(is|are|has|have|uses|operates|needs|requires)\b/i.test(s) || /\d/.test(s),
  );

}

/**
 * Lightweight abstractive stand-in used when derivation **`processor`** omits **`llm`**.
 *
 * @param originalText - Full source body (conversation summary prose).
 * @param cap - Max characters prior to truncation.
 * @returns First few sentences stitched, or prose slice when sentence split is empty.
 */
function shortExtractForDerivation(originalText: string, cap: number): string {


  const segs = splitSentences(originalText);


  const joined =


    segs.slice(0, 3).join('. ') ||


      truncate(originalText.replace(/\s+/g, ' ').trim(), cap);


  return truncate(joined.trim(), cap);

}


/**
 * Interpolates **`{{sourceText}}`** in **`template`**.
 *
 * @param template - Pattern string (may omit placeholder).
 * @param sourceText - Source conversation body injected into placeholders.
 */
function applyTemplateBody(template: string, sourceText: string): string {


  return template.replace(/\{\{sourceText\}\}/g, sourceText);


}


/**
 * Picks heuristic shard extractor from explicit profile or node type hints.
 *
 * @param t - Distillation trigger row from **`DEFAULT_MEM_GRAPH_SCHEMA`**.
 */
function inferDistillationProfile(
  t: MemGraphDistillationTrigger,
): 'facts' | 'preferences' | 'insights' | 'rollup_distilled' | 'none' {


  const explicit = t.heuristicProfile;


  if (explicit === 'none' || explicit === 'rollup_distilled') {


    return explicit;


  }



  if (explicit) {


    return explicit;


  }



  if (t.outputNodeType === 'preference') {


    return 'preferences';


  }



  if (t.outputNodeType === 'insight') {


    return 'insights';


  }



  if (t.processor === 'template') {


    return 'none';


  }



  return 'facts';

}


/**
 * Returns configured **`onNodeAdded`** when **`spaceName`** matches a schema row.
 *
 * @param spaceName - Ingested node space (e.g. **`conversation:summary`**).
 */
function getSchemaSpaceOnAdded(spaceName: string): MemGraphSpaceOnNodeAdded | null {


  const row = DEFAULT_MEM_GRAPH_SCHEMA.spaces.find((s) => s.spaceName === spaceName);


  return row?.onNodeAdded ?? null;


}

/**
 * Rate-limits suppression propagation storms per tenant + node pair.
 *
 * @param tenantId - Tenant key for the propagation map.
 * @param nodeId - Node whose neighbors may receive suppress fan-out.
 * @returns False when a recent propagation already ran inside the TTL window.
 */
function shouldPropagateSuppression(
  tenantId: string,
  nodeId: string,
): boolean {

  const now = Date.now();
  const key = `${tenantId}:${nodeId}`;
  const prev = suppressionPropagationSeen.get(key);

  if (prev !== undefined && now - prev < SUPPRESSION_PROPAGATION_TTL_MS) {
    return false;
  }

  suppressionPropagationSeen.set(key, now);
  return true;

}

// Map requested space to retrieval targets (e.g. summary → distilled + prefs).

/**
 * Expands a logical space name to concrete ZSET keys used by keyed retrieval.
 *
 * @param spaceName - Caller-facing space (e.g. conversation:summary).
 * @returns One or more physical spaces to scan (schema-driven expansion).
 */
function resolveRetrievalSpaces(spaceName: string): string[] {

  const s = DEFAULT_MEM_GRAPH_SCHEMA.spaces.find((x) => x.spaceName === spaceName);

  if (!s) {
    return [spaceName];
  }

  const out = new Set<string>();
  for (const d of s.onNodeAdded.distillations) {
    out.add(d.targetSpaceName);
  }
  for (const d of s.onNodeAdded.derivations) {
    out.add(d.targetSpaceName);
  }

  if (out.size === 0) {
    out.add(spaceName);
  }

  return [...out];

}

// --- Merge keyed / QnA / graph multi-space results with de-duplication ---

/**
 * Merges parallel QnA retrieval slices into one ranked list with explainability.
 *
 * @param results - Per-space QnA retrieval payloads (already ranked per slice).
 * @param limit - Hard cap on merged node count.
 * @returns Deduplicated nodes plus merged explainability counters.
 */
function mergeQnaResults(
  results: QnaRetrievalResult[],
  limit: number,
): QnaRetrievalResult {

  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) {
      if (!byId.has(n.id)) {
        byId.set(n.id, n);
      }
    }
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

/**
 * Merges keyed retrieval results from multiple resolved spaces.
 *
 * @param results - One keyed result per expanded space name.
 * @param limit - Hard cap on merged node count.
 * @returns Deduplicated nodes plus merged keyed explainability.
 */
function mergeKeyedResults(
  results: KeyedResult[],
  limit: number,
): KeyedResult {

  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) {
      if (!byId.has(n.id)) {
        byId.set(n.id, n);
      }
    }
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

/**
 * Merges graph retrieval slices from multiple seed spaces.
 *
 * @param results - One graph retrieval payload per expanded space.
 * @param limit - Hard cap on merged node count.
 * @returns Deduplicated nodes plus merged graph explainability.
 */
function mergeGraphResults(
  results: GraphRetrievalResult[],
  limit: number,
): GraphRetrievalResult {

  const byId = new Map<string, MemNode>();
  for (const r of results) {
    for (const n of r.nodes) {
      if (!byId.has(n.id)) {
        byId.set(n.id, n);
      }
    }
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

/**
 * Facade over the mem graph: writes, reads, and async workflow side-effects.
 */
export class MemService {
  /**
   * Binds this service to repository, policy, space resolver, and providers.
   *
   * @param deps - Injected ports (graph store, policy guard, optional embed/rerank).
   */
  constructor(private readonly deps: MemServiceDeps) {

  }

  /**
   * Validates and persists a new memory node; optionally embeds text.
   *
   * @param ctx - Caller tenancy + actor scopes used for policy checks.
   * @param input - Create payload (Zod-parsed before mint + upsert).
   * @returns The stored node including any embedding side effects.
   */
  async addNode(
    ctx: MemServiceContext,
    input: MemNodeCreateInput,
  ): Promise<SingleNodeResult> {

    const parsed = memNodeCreateSchema.parse(input);
    this.deps.spaces.assertSpaceAllowed(parsed.spaceName, ctx.tenantId, {});
    this.deps.policy.ensureSpaceAccess(
      { tenantId: ctx.tenantId, userId: parsed.userId, spaceName: parsed.spaceName },
      {},
      'write',
    );

    const node = mintMemNode(ctx.tenantId, parsed);
    const rawText = node.content.text ?? node.content.summary ?? '';

    // Optional embedding + bucket tag for hybrid / semantic retrieval paths.
    if (rawText.trim() && this.deps.embeddingProvider) {
      const emb = await this.deps.embeddingProvider(rawText);

      if (emb && emb.length > 1) {
        const attrs = (node.content.attributes ?? {}) as Record<string, unknown>;
        attrs[MEM_NODE_EMBEDDING_ATTRIBUTE] = emb;
        node.content.attributes = attrs;
        const bucketTag = embeddingBucketTagFromVector(emb);

        if (!node.tags.includes(bucketTag)) {
          node.tags = [...node.tags, bucketTag];
        }
      }
    }

    await this.deps.repo.upsertNode(node);

    return { node };

  }

  /**
   * Creates or updates a link after validating endpoints share the same user.
   *
   * @param ctx - Caller tenancy + scopes for policy checks.
   * @param input - Link endpoints, relation type, and optional weights.
   * @returns Persisted link plus hydrated endpoint nodes.
   */
  async linkUpsert(
    ctx: MemServiceContext,
    input: MemLinkCreateInput,
  ): Promise<LinkUpsertResult> {

    const parsed = memLinkCreateSchema.parse(input);

    if (parsed.fromNodeId === parsed.toNodeId) {
      throw new MemServiceValidationError('fromNodeId and toNodeId must differ');
    }

    const [fromNode, toNode] = await Promise.all([
      this.deps.repo.getNode(ctx.tenantId, parsed.fromNodeId),
      this.deps.repo.getNode(ctx.tenantId, parsed.toNodeId),
    ]);

    if (!fromNode || !toNode) {
      throw new MemServiceNotFoundError('node', {
        fromNodeId: parsed.fromNodeId,
        toNodeId: parsed.toNodeId,
      });
    }

    if (fromNode.userId !== toNode.userId) {
      throw new MemServiceValidationError('Endpoints must belong to same userId');
    }

    this.deps.spaces.assertSpaceAllowed(fromNode.spaceName, ctx.tenantId, {});
    this.deps.spaces.assertSpaceAllowed(toNode.spaceName, ctx.tenantId, {});
    const link = mintMemLink(ctx.tenantId, parsed);
    await this.deps.repo.upsertLink(link);

    return { link, fromNode, toNode };

  }

  /**
   * Increments reinforcement score on a node (bounded by cap).
   *
   * @param ctx - Caller tenancy + scopes.
   * @param input - Target node id and optional delta / cap overrides.
   * @returns Updated node snapshot after persistence.
   */
  async reinforce(
    ctx: MemServiceContext,
    input: { nodeId: string; delta?: number; cap?: number },
  ): Promise<SingleNodeResult> {

    const existing = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);

    if (!existing) {
      throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    }

    this.deps.spaces.assertSpaceAllowed(existing.spaceName, ctx.tenantId, {});
    const updated = applyReinforcementDelta(
      existing,
      input.delta ?? 0.25,
      input.cap ?? DEFAULT_REINFORCEMENT_CAP,
    );
    await this.deps.repo.upsertNode(updated);

    return { node: updated };

  }

  /**
   * Raises suppression so keyed retrieval can hide a node until cleared.
   *
   * @param ctx - Caller tenancy + scopes.
   * @param input - Node id plus optional suppression score / until / tag.
   * @returns Updated node snapshot after persistence.
   */
  async suppress(
    ctx: MemServiceContext,
    input: {
      nodeId: string;
      suppressionScore?: number;
      suppressUntil?: string | null;
      tag?: string;
    },
  ): Promise<SingleNodeResult> {

    const existing = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);

    if (!existing) {
      throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    }

    this.deps.spaces.assertSpaceAllowed(existing.spaceName, ctx.tenantId, {});
    const updated = applySuppressForRetrieval(existing, {
      suppressionScore: input.suppressionScore,
      suppressUntil: input.suppressUntil,
      tag: input.tag ?? 'workflow:suppressed_rest',
    });
    await this.deps.repo.upsertNode(updated);

    return { node: updated };

  }

  /**
   * Runs keyed, graph, QnA, or hybrid graph_semantic retrieval for one scope.
   *
   * @param ctx - Caller tenancy + scopes enforced by policy / space resolver.
   * @param input - Mode, user/space, optional query text, embeddings, limits.
   * @returns Node list + explainability payload (shape varies by `input.mode`).
   */
  async query(
    ctx: MemServiceContext,
    input: MemQueryInput,
  ): Promise<unknown> {

    const mode = input.mode ?? 'keyed';
    const rankWeights = input.rankWeights
      ? { ...DEFAULT_RETRIEVAL_RANK_WEIGHTS, ...input.rankWeights }
      : undefined;
    const resolvedSpaces = resolveRetrievalSpaces(input.spaceName);

    // QnA and graph_semantic share embedding resolution + per-space QnA seeds.
    if (mode === 'qna' || mode === 'graph_semantic') {
      const qnaQuery = input.query?.trim() ?? '';

      let qEmb = input.queryEmbedding;
      if (qEmb === undefined && qnaQuery && this.deps.embeddingProvider) {
        qEmb = await this.deps.embeddingProvider(qnaQuery);
      }

      const semanticWants = input.semanticWeight === undefined ? true : input.semanticWeight > 0;
      const primaryVectorTags = qEmb && semanticWants ? embeddingBucketProbeTagsFromVector(qEmb, 6) : null;
      const tagsFilter = input.tagsFilter ?? undefined;

      // Full QnA merge (optional lexical backfill when vector probes are used).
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

      // graph_semantic: QnA seeds, then bounded graph expansion from first space.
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
      for (const n of [...seedResult.nodes, ...graphResult.nodes]) {
        if (!byId.has(n.id)) {
          byId.set(n.id, n);
        }
      }

      const merged = [...byId.values()].slice(0, input.limit ?? 100);
      const nodes = this.deps.rerankProvider ? await this.deps.rerankProvider(qnaQuery, merged) : merged;
      return {
        nodes,
        explainability: {
          mode: 'graph_semantic',
          qna: seedResult.explainability,
          graph: graphResult.explainability,
        },
      };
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

    // Default: keyed retrieval across resolved spaces (may expand e.g. summary).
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

  /**
   * Loads a single node by id within the caller tenant.
   *
   * @param ctx - Caller tenancy (must match stored `tenantId` on the node).
   * @param nodeId - UUID primary key for the mem node row.
   * @returns Wrapper containing the hydrated node.
   */
  async getNode(
    ctx: MemServiceContext,
    nodeId: string,
  ): Promise<SingleNodeResult> {

    const node = await this.deps.repo.getNode(ctx.tenantId, nodeId);

    if (!node) {
      throw new MemServiceNotFoundError('node', { nodeId });
    }

    return { node };

  }

  /**
   * Lists incident links for a node in the requested direction.
   *
   * @param ctx - Caller tenancy + scopes.
   * @param input - Node id and optional `incoming` vs `outgoing` direction.
   * @returns Link list plus echo of node id and resolved direction.
   */
  async listNodeLinks(
    ctx: MemServiceContext,
    input: { nodeId: string; direction?: 'incoming' | 'outgoing' },
  ): Promise<ListLinksResult> {

    const direction = input.direction ?? 'outgoing';

    if (direction !== 'incoming' && direction !== 'outgoing') {
      throw new MemServiceValidationError('direction must be incoming or outgoing');
    }

    const node = await this.deps.repo.getNode(ctx.tenantId, input.nodeId);

    if (!node) {
      throw new MemServiceNotFoundError('node', { nodeId: input.nodeId });
    }

    const links =
      direction === 'incoming'
        ? await this.deps.repo.listLinksTo(ctx.tenantId, input.nodeId)
        : await this.deps.repo.listLinksFrom(ctx.tenantId, input.nodeId);

    return { nodeId: input.nodeId, direction, links };

  }

  /**
   * Deletes a link row and returns echo metadata for callers / audits.
   *
   * @param ctx - Caller tenancy + scopes.
   * @param linkId - UUID of the link to remove.
   * @returns Deleted link id, prior link record, and endpoint space hints.
   */
  async deleteLink(
    ctx: MemServiceContext,
    linkId: string,
  ): Promise<DeleteLinkResult> {

    const existing = await this.deps.repo.getLink(ctx.tenantId, linkId);

    if (!existing) {
      throw new MemServiceNotFoundError('link', { linkId });
    }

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

  /**
   * Deletes all nodes for a user compartment under the active tenant.
   *
   * @param ctx - Caller tenancy + scopes.
   * @param userId - Mem graph user id (often a fingerprint-derived id).
   * @returns Count of nodes removed from the backing store.
   */
  async deleteAllForUser(
    ctx: MemServiceContext,
    userId: string,
  ): Promise<UserDeleteResult> {

    if (!userId.trim()) {
      throw new MemServiceValidationError('Invalid userId');
    }

    const deletedNodes = await this.deps.repo.deleteAllForUser(ctx.tenantId, userId);

    return { deletedNodes };

  }

  private interpolateWorkflowPrompt(
    custom: string | undefined,
    fallback: string,
    sourceText: string,
  ): string {

    const tpl = custom?.trim() ? custom.trim() : fallback;
    return applyTemplateBody(tpl, sourceText);

  }

  /**
   * Invokes optional **`workflowLlmProvider`** for schema triggers with **`processor: 'llm'`**.
   *
   * @param ctx - Workflow tenancy + trace identifiers.
   * @param purpose - Distillation vs derivation routing label for HTTP providers.
   * @param cfg - Per-trigger **`llm`** block (prompt + model hints).
   * @param fallbackTpl - Default **`userPromptTemplate`** when omitted.
   * @param sourceText - Conversation source inserted at **`{{sourceText}}`**.
   */
  private async invokeWorkflowLlm(
    ctx: MemServiceContext,
    purpose: 'distillation' | 'derivation',
    cfg: MemGraphLlmTriggerConfig | undefined,
    fallbackTpl: string,
    sourceText: string,
  ): Promise<string | undefined> {

    const runner = this.deps.workflowLlmProvider;

    if (!runner) {
      return undefined;
    }

    const merged = (cfg ?? {}) as MemGraphLlmTriggerConfig;
    const userPrompt = this.interpolateWorkflowPrompt(
      merged.userPromptTemplate,
      fallbackTpl,
      sourceText,
    );
    const raw = await runner({
      tenantId: ctx.tenantId,
      traceId: ctx.traceId,
      purpose,
      modelId: merged.modelId,
      systemPrompt: merged.systemPrompt,
      userPrompt,
      temperature: merged.temperature,
      maxOutputChars: merged.maxOutputChars,
    });

    if (!raw?.trim()) {
      return undefined;
    }

    const cap = merged.maxOutputChars ?? 1024;
    return truncate(raw.trim(), Math.min(cap, 8000));

  }

  private shardTagFor(profile: 'facts' | 'preferences' | 'insights'): string {

    if (profile === 'preferences') {
      return 'extraction:preference';
    }

    if (profile === 'insights') {
      return 'extraction:insight';
    }

    return 'extraction:fact';

  }

  /**
   * Persists one distillation trigger row (heuristic shards, template, or LLM).
   *
   * @param ctx - Workflow actor context.
   * @param parsed - Validated **`mem.node.added`** envelope.
   * @param originalText - Full source body used for LLM / template rows.
   * @param sentences - Sentence split used for heuristic shard extractors.
   * @param trig - Schema distillation row from **`getSchemaSpaceOnAdded`**.
   * @param provenance - Trace strings stored on created nodes.
   * @param sourceType - Mem node **`source.type`** label for async rows.
   */
  private async materializeDistillationTrigger(
    ctx: MemServiceContext,
    parsed: MemAddedWorkflowEvent,
    originalText: string,
    sentences: string[],
    trig: MemGraphDistillationTrigger,
    provenance: string[],
    sourceType: string,
  ): Promise<string[]> {

    const created: string[] = [];

    if (!trig.enabled) {
      return created;
    }

    if (originalText.length < trig.minSourceChars) {
      return created;
    }

    const linkFromSource = async (toId: string) => {

      await this.linkUpsert(ctx, {
        fromNodeId: parsed.nodeId,
        toNodeId: toId,
        relationType: 'derived_from',
        weight: 0.9,
      });

    };

    const src = { type: sourceType, provenance };
    const maxShards = trig.maxShards ?? 8;

    if (trig.processor === 'llm') {
      const prose = await this.invokeWorkflowLlm(
        ctx,
        'distillation',
        trig.llm,
        DEFAULT_LLM_DISTILL_USER_TPL,
        originalText,
      );

      if (prose?.trim()) {
        const row = await this.addNode(ctx, {
          userId: parsed.userId,
          spaceName: trig.targetSpaceName,
          nodeType: trig.outputNodeType,
          content: { text: prose },
          tags: ['async:distillation', 'extraction:llm'],
          source: src,
        });
        await linkFromSource(row.node.id);
        created.push(trig.outputNodeType);
        return created;
      }

    }

    if (trig.processor === 'template') {
      const layout = trig.template ?? { bodyTemplate: '{{sourceText}}' };
      const rawText = applyTemplateBody(
        layout.bodyTemplate ?? '{{sourceText}}',
        originalText,
      );
      const cap = layout.truncateTo ?? 2000;
      const text = truncate(rawText, cap);
      const tags = ['async:distillation'];

      if (text.includes('DISTILLED:')) {
        tags.push('async:rollup');
      }

      const row = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: trig.targetSpaceName,
        nodeType: trig.outputNodeType,
        content: { text },
        tags,
        source: src,
      });
      await linkFromSource(row.node.id);
      created.push(trig.outputNodeType);
      return created;
    }

    const profile = inferDistillationProfile(trig);

    if (profile === 'none' || profile === 'rollup_distilled') {
      return created;
    }

    let pieces: string[] = [];

    if (profile === 'facts') {
      pieces = extractFacts(sentences).slice(0, maxShards);
    }
    else if (profile === 'preferences') {
      pieces = extractPreferences(sentences).slice(0, maxShards);
    }
    else {
      pieces = extractInsights(sentences).slice(0, maxShards);
    }

    const shardLab = this.shardTagFor(profile);

    for (const chunk of pieces) {
      const row = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: trig.targetSpaceName,
        nodeType: trig.outputNodeType,
        content: { text: truncate(chunk, 220) },
        tags: ['async:distillation', shardLab],
        source: src,
      });
      await linkFromSource(row.node.id);
      created.push(trig.outputNodeType);
    }

    return created;

  }

  /**
   * Runs all distillation rows for a schema-configured space.
   *
   * @param model - **`onNodeAdded`** block for the ingested space.
   */
  private async runConfiguredDistillations(
    ctx: MemServiceContext,
    parsed: MemAddedWorkflowEvent,
    originalText: string,
    sentences: string[],
    model: MemGraphSpaceOnNodeAdded,
    provenance: string[],
    sourceType: string,
  ): Promise<string[]> {

    const acc: string[] = [];

    for (const trig of model.distillations) {
      const next = await this.materializeDistillationTrigger(
        ctx,
        parsed,
        originalText,
        sentences,
        trig,
        provenance,
        sourceType,
      );
      acc.push(...next);
    }

    return acc;

  }

  /**
   * Runs derivation rows (summaries or template text) tied to **`mem.node.added`**.
   */
  private async runConfiguredDerivations(
    ctx: MemServiceContext,
    parsed: MemAddedWorkflowEvent,
    originalText: string,
    model: MemGraphSpaceOnNodeAdded,
    provenance: string[],
    sourceType: string,
  ): Promise<string[]> {

    const acc: string[] = [];

    for (const trig of model.derivations) {

      const rowLabels = await this.materializeDerivationTrigger(
        ctx,
        parsed,
        originalText,
        trig,
        provenance,
        sourceType,
      );
      acc.push(...rowLabels);

    }

    return acc;

  }

  /**
   * Creates one derivation trigger output (supports LLM fallback to heuristic text).
   */
  private async materializeDerivationTrigger(
    ctx: MemServiceContext,
    parsed: MemAddedWorkflowEvent,
    originalText: string,
    trig: MemGraphDerivationTrigger,
    provenance: string[],
    sourceType: string,
  ): Promise<string[]> {


    const out: string[] = [];

    if (!trig.enabled) {
      return out;
    }


    if (originalText.length < trig.minSourceChars) {
      return out;
    }

    let body: string | undefined;

    if (trig.processor === 'llm') {
      body = await this.invokeWorkflowLlm(
        ctx,
        'derivation',
        trig.llm,
        DEFAULT_LLM_DERIVE_USER_TPL,
        originalText,
      );
    }

    const cap = trig.template?.truncateTo ?? 400;

    if (!body?.trim()) {

      if (trig.processor === 'template') {
        body = truncate(
          applyTemplateBody(trig.template?.bodyTemplate ?? '{{sourceText}}', originalText),
          cap,
        );
      }

      else if ((trig.heuristicProfile ?? 'short_extract') === 'short_extract') {
        body = shortExtractForDerivation(originalText, cap);
      }

    }

    const text = body?.trim();

    if (!text) {
      return out;
    }

    let writes = 0;

    for (; writes < trig.maxDerivedPerSource; writes += 1) {

      const row = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: trig.targetSpaceName,
        nodeType: trig.outputNodeType,
        content: { text },
        tags: ['async:derivation'],
        source: { type: sourceType, provenance },
      });


      await this.linkUpsert(ctx, {
        fromNodeId: parsed.nodeId,

        toNodeId: row.node.id,

        relationType: trig.relationType,

        weight: 0.9,

      });


      out.push(trig.outputNodeType);

    }

    return out;

  }

  /**
   * Mirrors anonymized text into **`workspace:general`** (**`collective`** user).
   */
  private async emitCollectiveMirror(
    ctx: MemServiceContext,
    originalText: string,
    provenance: string[],
  ): Promise<void> {

    await this.addNode(ctx, {
      userId: 'collective',
      spaceName: 'workspace:general',
      nodeType: 'collective_fact',
      content: { text: truncate(`COLLECTIVE: ${anonymizeText(originalText)}`, 220) },
      tags: ['async:collective'],
      source: { type: 'async-processor', provenance },
    });

  }

  /**
   * Handles async mem workflow events (distillation, link projections, etc.).
   *
   * @param ctx - Workflow actor context (tenant must match event payload).
   * @param event - Raw JSON envelope (validated via `parseMemWorkflowEvent`).
   * @returns Whether the event was recognized and optional created node labels.
   */
  async processWorkflowEvent(
    ctx: MemServiceContext,
    event: unknown,
  ): Promise<WorkflowEventResult> {

    const parsed = parseMemWorkflowEvent(event);

    if (!parsed) {
      return { handled: false };
    }

    if (parsed.tenantId !== ctx.tenantId) {
      return { handled: false };
    }

    // --- mem.node.added: schema distillation + derivations + collective mirror ---
    if (parsed.eventType === 'mem.node.added') {
      if (DERIVED_NODE_TYPES.has(parsed.nodeType)) {
        return { handled: true };
      }

      const n = await this.deps.repo.getNode(ctx.tenantId, parsed.nodeId);

      if (!n) {
        return { handled: false };
      }

      const originalText = asString(n.content?.text) ?? asString(n.content?.summary) ?? '';

      if (!originalText) {
        return { handled: false };
      }

      const created: string[] = [];
      const provenance = [`mem-service:workflow:${ctx.traceId ?? 'unknown'}`];
      const sentences = splitSentences(originalText);
      const onAdded = getSchemaSpaceOnAdded(parsed.spaceName);
      const sourceType =
        parsed.spaceName === CONVERSATION_SUMMARY_SPACE
          ? 'async-conversation-summary'
          : 'async-processor';

      if (onAdded) {
        const distilled = await this.runConfiguredDistillations(
          ctx,
          parsed,
          originalText,
          sentences,
          onAdded,
          provenance,
          sourceType,
        );
        const derived = await this.runConfiguredDerivations(
          ctx,
          parsed,
          originalText,
          onAdded,
          provenance,
          sourceType,
        );
        await this.emitCollectiveMirror(ctx, originalText, provenance);
        return {
          handled: true,
          created: [...distilled, ...derived, 'collective_fact'],
        };
      }

      const rollup = await this.addNode(ctx, {
        userId: parsed.userId,
        spaceName: parsed.spaceName,
        nodeType: 'distilled_fact',
        content: { text: truncate(`DISTILLED: ${originalText}`, 220) },
        tags: ['async:distillation', 'async:rollup'],
        source: { type: 'async-processor', provenance },
      });
      created.push('distilled_fact');
      await this.linkUpsert(ctx, {
        fromNodeId: parsed.nodeId,
        toNodeId: rollup.node.id,
        relationType: 'derived_from',
        weight: 0.9,
      });
      await this.emitCollectiveMirror(ctx, originalText, provenance);
      created.push('collective_fact');
      return { handled: true, created };
    }

    // --- mem.link.upserted: projection node + light reinforcement on endpoints ---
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

    // --- mem.link.deleted: soft suppress endpoints to damp stale graph paths ---
    if (parsed.eventType === 'mem.link.deleted') {
      await this.suppress(ctx, { nodeId: parsed.fromNodeId, suppressionScore: 0.15, tag: 'workflow:suppress_propagation' });
      await this.suppress(ctx, { nodeId: parsed.toNodeId, suppressionScore: 0.15, tag: 'workflow:suppress_propagation' });
      return { handled: true };
    }

    // --- mem.node.updated: propagate reinforce / suppress along incident links ---
    if (parsed.eventType === 'mem.node.updated') {
      if (parsed.reason === 'reinforce') {
        const [out, inc] = await Promise.all([
          this.deps.repo.listLinksFrom(ctx.tenantId, parsed.nodeId),
          this.deps.repo.listLinksTo(ctx.tenantId, parsed.nodeId),
        ]);
        const neighbors = new Set<string>();
        for (const l of [...out, ...inc]) {
          if (l.fromNodeId === parsed.nodeId) {
            neighbors.add(l.toNodeId);
          }
          if (l.toNodeId === parsed.nodeId) {
            neighbors.add(l.fromNodeId);
          }
        }

        for (const nid of neighbors) {
          await this.reinforce(ctx, { nodeId: nid, delta: 0.05 });
        }

        return { handled: true };
      }

      if (parsed.reason === 'suppress') {
        if (!shouldPropagateSuppression(ctx.tenantId, parsed.nodeId)) {
          return { handled: true };
        }

        const [out, inc] = await Promise.all([
          this.deps.repo.listLinksFrom(ctx.tenantId, parsed.nodeId),
          this.deps.repo.listLinksTo(ctx.tenantId, parsed.nodeId),
        ]);
        const neighbors = new Set<string>();
        for (const l of [...out, ...inc]) {
          if (l.fromNodeId === parsed.nodeId) {
            neighbors.add(l.toNodeId);
          }
          if (l.toNodeId === parsed.nodeId) {
            neighbors.add(l.fromNodeId);
          }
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
