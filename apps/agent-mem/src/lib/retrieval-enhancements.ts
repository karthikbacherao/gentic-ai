import type { MemNode } from '@repo/lib/gentic/mem';

type GeminiRerankResponse = {
  items?: Array<{ id?: string; score?: number }>;
};

function textForRerank(node: MemNode): string {
  return `${node.content.text ?? ''}\n${node.content.summary ?? ''}\n${node.tags.join(' ')}`.trim();
}

export function mergeUniqueNodesByPriority(groups: MemNode[][], limit: number): MemNode[] {
  const out: MemNode[] = [];
  const seen = new Set<string>();
  const cap = Math.max(1, Math.min(500, limit));
  for (const g of groups) {
    for (const n of g) {
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      out.push(n);
      if (out.length >= cap) return out;
    }
  }
  return out;
}

export async function rerankWithGeminiIfConfigured(query: string, nodes: MemNode[]): Promise<MemNode[]> {
  const q = query.trim();
  if (!q || nodes.length <= 1) return nodes;

  const url = process.env.AGENT_MEM_GEMINI_RERANK_URL?.trim();
  if (!url) return nodes;

  const timeoutMs = Math.min(
    60_000,
    Math.max(1000, Number.parseInt(process.env.AGENT_MEM_GEMINI_RERANK_TIMEOUT_MS ?? '8000', 10) || 8000),
  );
  const bearer = process.env.AGENT_MEM_GEMINI_RERANK_BEARER?.trim();

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'agent-mem/gemini-rerank',
    };
    if (bearer) headers.Authorization = `Bearer ${bearer}`;

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: q,
        items: nodes.map((n) => ({ id: n.id, text: textForRerank(n) })),
      }),
      signal: ac.signal,
    });
    if (!res.ok) return nodes;

    const body = (await res.json().catch(() => null)) as GeminiRerankResponse | null;
    const items = body?.items;
    if (!Array.isArray(items) || items.length === 0) return nodes;

    const scoreById = new Map<string, number>();
    for (const row of items) {
      if (!row || typeof row.id !== 'string') continue;
      const score = typeof row.score === 'number' && Number.isFinite(row.score) ? row.score : 0;
      scoreById.set(row.id, score);
    }
    if (scoreById.size === 0) return nodes;

    const out = [...nodes];
    out.sort((a, b) => {
      const sa = scoreById.get(a.id) ?? Number.NEGATIVE_INFINITY;
      const sb = scoreById.get(b.id) ?? Number.NEGATIVE_INFINITY;
      if (sb !== sa) return sb - sa;
      return a.id.localeCompare(b.id);
    });
    return out;
  } catch {
    return nodes;
  } finally {
    clearTimeout(timer);
  }
}

