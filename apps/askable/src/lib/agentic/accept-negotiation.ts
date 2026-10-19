/**
 * Accept header negotiation for text/html vs text/markdown (acceptmarkdown.com).
 *
 * Agent-reachability rule: unknown Accept values (e.g. application/json) MUST fall
 * back to text/html — never 406 — so crawlers and agents can always fetch the page.
 * 406 only when every produced type is explicitly rejected with q=0.
 */

export const PRODUCES = ['text/html', 'text/markdown'] as const;

export type ProducedMediaType = (typeof PRODUCES)[number];

type AcceptEntry = { type: string; q: number; specificity: number };

export function parseAccept(header: string): AcceptEntry[] {
  return header.split(',').map((raw) => {
    const parts = raw
      .trim()
      .split(';')
      .map((s) => s.trim());
    const type = (parts[0] || '*/*').toLowerCase();
    let q = 1;
    for (const param of parts.slice(1)) {
      const [name, value] = param.split('=').map((s) => s.trim());
      if (name === 'q') {
        const parsed = Number(value);
        if (!Number.isNaN(parsed)) q = Math.max(0, Math.min(1, parsed));
      }
    }
    const specificity = type === '*/*' ? 0 : type.endsWith('/*') ? 1 : 2;
    return { type, q, specificity };
  });
}

function matches(entry: AcceptEntry, candidate: string): boolean {
  if (entry.type === '*/*') return true;
  if (entry.type.endsWith('/*')) return candidate.startsWith(entry.type.slice(0, -1));
  return entry.type === candidate;
}

function explicitlyRejected(entries: AcceptEntry[], candidate: string): boolean {
  // Most specific matching range wins (RFC 9110). If the best match has q=0, rejected.
  let matched: AcceptEntry | null = null;
  for (const e of entries) {
    if (!matches(e, candidate)) continue;
    if (
      matched === null ||
      e.specificity > matched.specificity
    ) {
      matched = e;
    }
  }
  return matched !== null && matched.q <= 0;
}

/**
 * Pick the best representation among PRODUCES.
 * Returns null only when every produced type is explicitly rejected (406).
 * Unmatched Accept (e.g. application/json) falls back to text/html for reachability.
 */
export function preferredType(header: string | null): ProducedMediaType | null {
  if (!header) return 'text/html';
  const entries = parseAccept(header);
  if (entries.length === 0) return 'text/html';

  let bestType: ProducedMediaType | null = null;
  let bestQ = -1;
  let bestPosition = Infinity;

  for (const candidate of PRODUCES) {
    let matched: AcceptEntry | null = null;
    let matchedPosition = Infinity;
    for (let idx = 0; idx < entries.length; idx++) {
      const e = entries[idx];
      if (!matches(e, candidate)) continue;
      if (
        matched === null ||
        e.specificity > matched.specificity ||
        (e.specificity === matched.specificity && idx < matchedPosition)
      ) {
        matched = e;
        matchedPosition = idx;
      }
    }
    if (matched === null) continue;
    if (matched.q <= 0) continue;

    if (matched.q > bestQ || (matched.q === bestQ && matchedPosition < bestPosition)) {
      bestQ = matched.q;
      bestPosition = matchedPosition;
      bestType = candidate;
    }
  }

  if (bestType) return bestType;

  const allExplicitlyRejected = PRODUCES.every((candidate) => explicitlyRejected(entries, candidate));
  if (allExplicitlyRejected) return null;

  // Agents often send Accept: application/json — still serve HTML so crawlers can reach the page.
  return 'text/html';
}

/** Vary tokens required for content-negotiated markdown responses. */
export const MARKDOWN_VARY = 'Accept, Accept-Encoding';

export function appendVaryAccept(headers: Headers): void {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', MARKDOWN_VARY);
    return;
  }
  const tokens = existing.split(',').map((s) => s.trim().toLowerCase());
  let next = existing;
  if (!tokens.includes('accept')) {
    next = `${next}, Accept`;
  }
  if (!tokens.includes('accept-encoding')) {
    next = `${next}, Accept-Encoding`;
  }
  headers.set('Vary', next);
}

export function markdownResponseHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    'Content-Type': 'text/markdown; charset=utf-8',
    Vary: MARKDOWN_VARY,
    'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400',
    ...extra,
  };
}
