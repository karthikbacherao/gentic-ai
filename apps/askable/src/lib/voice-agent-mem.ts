/**
 * Askable voice ↔ AgentMem integration via **`@repo/lib/gentic/mem`** (Redis, same key layout as **`apps/agent-mem`**).
 *
 * **Env (optional — when Redis URL is unset, all functions no-op):**
 * - **`ASKABLE_AGENT_MEM_REDIS_URL`** — preferred full Redis URL for the AgentMem graph (same instance as agent-mem).
 * - **`REDIS_URL`** — fallback when the dedicated URL is not set (common in shared-env deployments).
 *
 * **Async LLM summaries:** point **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL`** (on agent-runtime / agent-mem) to
 * **`/api/agent-mem/workflow-llm`** on this app; **`AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER`** must match
 * **`AGENT_MEM_API_TOKEN`** (see **`apps/agent-mem`** README).
 *
 * **After ingest (`addNode`)**, when **`AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL`** is set, Askable **`POST`s** the
 * **`mem.node.added`** envelope to agent-runtime **`/jobs`** (same contract as **`agent-mem`**’s
 * **`workflow-runtime-client`**) so async distillation can still run. Workflow Manager / webhook paths are not
 * duplicated here.
 *
 * Setup latency: logs **`voice_agent_mem.setup.context_ms`** with **`durationMs`** when AgentMem context is fetched.
 */

import Redis from 'ioredis';
import {
  MemService,
  PermissiveMemPolicyGuard,
  StubMemSpaceResolver,
  createRedisMemRepository,
  memAddedWorkflowEventSchema,
  type MemNode,
  type MemServiceContext,
} from '@repo/lib/gentic/mem';

import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('voice-agent-mem');

function voiceCtx(partial: Pick<MemServiceContext, 'tenantId'>): MemServiceContext {
  return {
    tenantId: partial.tenantId,
    actorType: 'external_api',
    scopes: ['mem:*'],
  };
}

function readRuntimeWorkflowTimeoutMs(): number {
  const raw = process.env.AGENT_MEM_WORKFLOW_RUNTIME_TIMEOUT_MS?.trim();
  if (!raw) return 15_000;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 1000 ? Math.min(60_000, n) : 15_000;
}

function runtimeJobsOrigin(baseUrl: string): string | undefined {
  try {
    const u = new URL(baseUrl);
    return `${u.protocol}//${u.host}`;
  } catch {
    return undefined;
  }
}

/** Node/Undici often surface only `fetch failed`; `cause` holds `ECONNREFUSED`, TLS, DNS, etc. */
function fetchFailureFields(e: unknown): Record<string, unknown> {
  if (!(e instanceof Error)) return { raw: String(e) };
  const out: Record<string, unknown> = {
    message: e.message,
    name: e.name,
  };
  const cause = (e as Error & { cause?: unknown }).cause;
  if (cause instanceof Error) {
    out.causeMessage = cause.message;
    out.causeName = cause.name;
    const ne = cause as NodeJS.ErrnoException & { hostname?: string };
    if (typeof ne.code === 'string') out.errnoCode = ne.code;
    if (typeof ne.syscall === 'string') out.syscall = ne.syscall;
    if (typeof ne.hostname === 'string') out.dnsHost = ne.hostname;
  } else if (cause !== undefined) {
    out.cause = String(cause);
  }
  return out;
}

function resolveAgentMemRedisUrl(): string | null {
  const dedicated = process.env.ASKABLE_AGENT_MEM_REDIS_URL?.trim();
  if (dedicated) return dedicated;
  const agentMem = process.env.AGENT_MEM_REDIS_URL?.trim();
  if (agentMem) return agentMem;
  const shared = process.env.REDIS_URL?.trim();
  return shared || null;
}

let cachedRedis: Redis | undefined;
let cachedService: MemService | undefined;

export function getAskableMemService(): MemService | null {
  return getVoiceMemService();
}

function getVoiceMemService(): MemService | null {
  const url = resolveAgentMemRedisUrl();
  if (!url) return null;
  if (!cachedRedis) {
    cachedRedis = new Redis(url, { maxRetriesPerRequest: 2 });
    cachedRedis.on('error', (err) => {
      logger.warn('voice_agent_mem.redis_error', { message: err instanceof Error ? err.message : String(err) });
    });
  }
  if (!cachedService) {
    // Askable and @repo/lib may resolve different physical `ioredis` installs; runtime is compatible.
    cachedService = new MemService({
      repo: createRedisMemRepository(cachedRedis as never),
      policy: new PermissiveMemPolicyGuard(),
      spaces: new StubMemSpaceResolver(),
    });
  }
  return cachedService;
}

/** Stable anonymous user id for AgentMem (`userId` on nodes) from widget fingerprint. */
export function sanitizeVoiceMemUserId(fingerprint: string): string {
  const s = String(fingerprint ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return s.length > 0 ? s : 'anonymous_user';
}

export function isVoiceAgentMemConfigured(): boolean {
  return resolveAgentMemRedisUrl() !== null;
}

/** 
 * Keyed retrieval defaults mix reinforcement / quality; 
 * voice context should track wall-clock freshness (see `retrievalRankScore` 
 * recency decay from `updatedAt`). 
 */
const VOICE_MEM_KEYED_RANK_WEIGHTS = {
  relevance: 0,
  reinforcement: 0,
  quality: 0,
} as const;

async function memKeyedQueryNodes(
  service: MemService,
  tenantId: string,
  userId: string,
  spaceName: string,
  limit: number,
): Promise<MemNode[]> {
  const ctx = voiceCtx({ tenantId });
  const raw = await service.query(ctx, {
    mode: 'keyed',
    userId,
    spaceName,
    limit,
    rankWeights: { ...VOICE_MEM_KEYED_RANK_WEIGHTS },
  });
  if (!raw || typeof raw !== 'object' || !('nodes' in raw)) return [];
  const nodes = (raw as { nodes: MemNode[] }).nodes;
  return Array.isArray(nodes) ? nodes : [];
}

function nodeText(n: MemNode): string {
  const t = n.content?.text ?? n.content?.summary ?? '';
  return typeof t === 'string' ? t.trim() : '';
}

function sortByRecencyDesc(nodes: MemNode[]): MemNode[] {
  return [...nodes].sort((a, b) => {
    /** Prefer `updatedAt` — matches Redis zset scoring and ingest / workflow touch order; fall back to event/creation time. */
    const ta = Date.parse(String(a.updatedAt ?? a.eventTime ?? a.createdAt ?? 0)) || 0;
    const tb = Date.parse(String(b.updatedAt ?? b.eventTime ?? b.createdAt ?? 0)) || 0;
    return tb - ta;
  });
}

/**
 * Best-effort **`POST /jobs`** to agent-runtime with **`mem.node.added`** (mirrors **`agent-mem`** runtime client only).
 */
async function postMemNodeAddedToAgentRuntime(node: MemNode): Promise<void> {
  const baseUrl = process.env.AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) return;

  const raw = {
    eventType: 'mem.node.added' as const,
    tenantId: node.tenantId,
    nodeId: node.id,
    userId: node.userId,
    spaceName: node.spaceName,
    nodeType: node.nodeType,
    schemaVersion: node.schemaVersion,
  };
  const parsed = memAddedWorkflowEventSchema.safeParse(raw);
  if (!parsed.success) {
    logger.warn('voice_agent_mem.runtime_enqueue_invalid_event', { issues: parsed.error.flatten() });
    return;
  }

  logger.debug('voice_agent_mem.runtime_enqueue_event', { event: parsed.data });
  const timeoutMs = readRuntimeWorkflowTimeoutMs();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const bearer = process.env.AGENT_MEM_WORKFLOW_RUNTIME_BEARER?.trim();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'askable/voice-agent-mem',
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  try {
    const res = await fetch(`${baseUrl}/jobs`, {
      method: 'POST',
      signal: ac.signal,
      headers,
      body: JSON.stringify({ payload: parsed.data }),
    });
    if (!res.ok) {
      logger.warn('voice_agent_mem.runtime_enqueue_non_ok', { status: res.status });
    }
    logger.debug('voice_agent_mem.runtime_enqueue_success', { status: res.status });
  } catch (e) {
    logger.warn('voice_agent_mem.runtime_enqueue_failed', {
      baseUrlOrigin: runtimeJobsOrigin(baseUrl),
      ...fetchFailureFields(e),
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches distilled facts (excluding rollup echo nodes), preferences, derived summaries
 * from **`conversation:distilled`** (`async:derivation`), and the last five raw
 * **`conversation:summary`** nodes.
 */
export async function buildVoiceAgentMemPromptAppendix(
  tenantId: string,
  fingerprint: string,
): Promise<string | null> {
  const service = getVoiceMemService();
  if (!service || !tenantId?.trim()) return null;
  const userId = sanitizeVoiceMemUserId(fingerprint);

  const [distilled, prefs, summarySpace] = await Promise.all([
    memKeyedQueryNodes(service, tenantId, userId, 'conversation:distilled', 120),
    memKeyedQueryNodes(service, tenantId, userId, 'profile:preferences', 80),
    memKeyedQueryNodes(service, tenantId, userId, 'conversation:summary', 40),
  ]);

  const tagList = (n: MemNode) => (Array.isArray(n.tags) ? n.tags : []);

  const facts = distilled
    .filter((n) => n.nodeType === 'distilled_fact')
    .filter((n) => !tagList(n).includes('async:rollup'))
    .map(nodeText)
    .filter(Boolean);
  const uniqueFacts = [...new Set(facts)].slice(0, 24);

  const prefTexts = prefs
    .filter((n) => n.nodeType === 'preference')
    .map(nodeText)
    .filter(Boolean);
  const uniquePrefs = [...new Set(prefTexts)].slice(0, 24);

  const derivedSummaryTexts = sortByRecencyDesc(
    distilled.filter(
      (n) => n.nodeType === 'summary' || tagList(n).includes('async:derivation'),
    ),
  )
    .map(nodeText)
    .filter(Boolean);
  const uniqueDerivedSummaries = [...new Set(derivedSummaryTexts)].slice(0, 5);
  const derivedBullets =
    uniqueDerivedSummaries.map((text, i) => `${i + 1}. ${text}`).join('\n') || '';

  const rawSummaryNodes = sortByRecencyDesc(
    summarySpace.filter((n) => n.nodeType === 'conversation_summary' || n.nodeType === 'summary'),
  ).slice(0, 5);
  const summaryBullets = rawSummaryNodes.map((n, i) => `${i + 1}. ${nodeText(n) || '(empty)'}`);

  const hasAny =
    uniqueFacts.length > 0 ||
    uniquePrefs.length > 0 ||
    summaryBullets.length > 0 ||
    uniqueDerivedSummaries.length > 0;
  if (!hasAny) return null;

  const factsBlock =
    uniqueFacts.length > 0 ? uniqueFacts.map((f) => `- ${f}`).join('\n') : '(No stored facts yet.)';
  const prefsBlock =
    uniquePrefs.length > 0 ? uniquePrefs.map((p) => `- ${p}`).join('\n') : '(No stored preferences yet.)';
  const derivedBlock =
    derivedBullets || '(No derived conversation summaries stored yet.)';
  const convBlock =
    summaryBullets.length > 0
      ? summaryBullets.join('\n')
      : '(No prior conversation summaries on record.)';

  return [
    '## User Facts - Known facts about the user from previous conversations',
    '',
    factsBlock,
    '',
    '## User Preferences - Preferences communicated by the user in prior conversations',
    '',
    prefsBlock,
    '',
    '## Derived summaries - Condensed summaries from past conversations (async workflow)',
    '',
    derivedBlock,
    '',
    '## Recent raw conversation summaries (last 5 ingested summaries)',
    '',
    convBlock,
  ].join('\n');
}

/**
 * After a voice session summary is generated, persist a **`conversation:summary`** node so async
 * workflows can distill facts/preferences (same path as agent-mem standalone).
 */
export async function ingestVoiceConversationSummaryToAgentMem(input: {
  tenantId: string;
  memUserId: string;
  summaryText: string;
  siteId?: string;
  sessionId?: string;
}): Promise<void> {
  const service = getVoiceMemService();
  if (!service || !input.tenantId?.trim() || !input.memUserId?.trim() || !input.summaryText?.trim()) {
    return;
  }
  const raw = input.summaryText.trim();
  const bodyText = raw.toLowerCase().startsWith('conversation summary:') ? raw : `Conversation summary: ${raw}`;

  const tags = ['askable-voice', 'source:voice-proxy'];
  if (input.siteId) tags.push(`site:${String(input.siteId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`);
  if (input.sessionId) {
    tags.push(`session:${String(input.sessionId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`);
  }

  try {
    const ctx = voiceCtx({ tenantId: input.tenantId.trim() });
    const { node } = await service.addNode(ctx, {
      userId: input.memUserId.trim(),
      spaceName: 'conversation:summary',
      nodeType: 'conversation_summary',
      content: { text: bodyText },
      tags,
    });
    await postMemNodeAddedToAgentRuntime(node);
    logger.info('AgentMem conversation summary ingested (library)', {
      tenantId: input.tenantId,
      userId: input.memUserId,
      nodeId: node.id,
      siteId: input.siteId,
      sessionId: input.sessionId,
    });
  } catch (e) {
    logger.warn('AgentMem add summary failed (library)', {
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

export type VoiceAgentMemMergeSource =
  | 'voice_proxy'
  | 'playground'
  | 'dashboard'
  | 'multimodal_proxy';

export type VoiceAgentMemMergeContext = {
  siteId: string;
  fingerprintSample?: string;
  /** Session mint path — used for prompt debug / AgentMem logging. */
  source?: VoiceAgentMemMergeSource;
};

const VOICE_AGENT_MEM_MERGE_SOURCES = new Set<VoiceAgentMemMergeSource>([
  'voice_proxy',
  'playground',
  'dashboard',
  'multimodal_proxy',
]);

export function normalizeVoiceAgentMemMergeSource(
  value: string | null | undefined,
  fallback: VoiceAgentMemMergeSource = 'playground',
): VoiceAgentMemMergeSource {
  const trimmed = value?.trim();
  if (trimmed && VOICE_AGENT_MEM_MERGE_SOURCES.has(trimmed as VoiceAgentMemMergeSource)) {
    return trimmed as VoiceAgentMemMergeSource;
  }
  return fallback;
}

/**
 * @deprecated Use {@link buildVoiceSessionSystemPrompt} from `@/lib/user-section/build-voice-session-prompt`.
 * Merge base system prompt with optional AgentMem appendix; logs the appendix at info for ops.
 * Logs wall-clock time for the AgentMem fetch as **`voice_agent_mem.setup.context_ms`**.
 */
export async function mergeVoiceSystemPromptWithAgentMemContext(
  baseSystemPrompt: string,
  tenantId: string,
  fingerprint: string,
  mergeCtx?: VoiceAgentMemMergeContext,
): Promise<string> {
  if (!getVoiceMemService() || !tenantId?.trim()) return baseSystemPrompt;

  const t0 = Date.now();
  const appendix = await buildVoiceAgentMemPromptAppendix(tenantId, fingerprint);
  const durationMs = Date.now() - t0;

  logger.info('voice_agent_mem.setup.context_ms', {
    durationMs,
    hasAppendix: Boolean(appendix),
    tenantId: tenantId.trim(),
    memUserId: sanitizeVoiceMemUserId(fingerprint),
    siteId: mergeCtx?.siteId,
    source: mergeCtx?.source ?? 'voice_proxy',
  });

  if (!appendix) return baseSystemPrompt;

  const merged = `${baseSystemPrompt}\n\n${appendix}`;
  logger.info('Voice setup prompt: AgentMem context appended', {
    tenantId,
    memUserId: sanitizeVoiceMemUserId(fingerprint),
    appendixCharLength: appendix.length,
    appendix,
  });
  return merged;
}
