import { EMBEDDING_DIMS, embedTextToVector } from '@repo/lib/gentic/mem';

type EmbeddingProviderResponse = {
  embedding: number[];
};

function sanitizeEmbedding(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const out: number[] = [];
  for (const x of raw) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return null;
    out.push(Math.max(-1, Math.min(1, x)));
  }
  return out;
}

async function fetchEmbeddingFromProviderIfConfigured(text: string): Promise<number[] | null> {
  const url = process.env.AGENT_MEM_EMBEDDING_PROVIDER_URL?.trim();
  if (!url) return null;

  const timeoutMs = Math.min(
    60_000,
    Math.max(1000, Number.parseInt(process.env.AGENT_MEM_EMBEDDING_TIMEOUT_MS ?? '8000', 10) || 8000),
  );
  const authBearer = process.env.AGENT_MEM_EMBEDDING_PROVIDER_BEARER?.trim();

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'agent-mem/embedding-provider',
    };
    if (authBearer) headers.Authorization = `Bearer ${authBearer}`;

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text, dims: EMBEDDING_DIMS }),
      signal: ac.signal,
    });
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as EmbeddingProviderResponse | null;
    return sanitizeEmbedding(body?.embedding);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Managed embedding pipeline entrypoint for `apps/agent-mem`.
 *
 * Order:
 * 1) centralized provider URL (`AGENT_MEM_EMBEDDING_PROVIDER_URL`) when configured
 * 2) deterministic local fallback (`embedTextToVector`)
 */
export async function getManagedEmbedding(text: string): Promise<number[]> {
  const t = text.trim();
  if (!t) return Array.from({ length: EMBEDDING_DIMS }, () => 0);

  const remote = await fetchEmbeddingFromProviderIfConfigured(t);
  if (remote) return remote;

  return embedTextToVector(t);
}

