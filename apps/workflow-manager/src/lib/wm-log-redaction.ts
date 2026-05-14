const REDACTED = '[redacted]';

/** Keys (case-insensitive) whose string values are replaced for logs / diagnostics (**S5** / WM spec §14). */
const SENSITIVE_KEY_SUBSTRINGS = [
  'resumetoken',
  'authorization',
  'password',
  'bearertoken',
  'apikey',
  'api_key',
  'client_secret',
];

function isSensitiveKey(key: string): boolean {
  const k = key.toLowerCase().replace(/_/g, '');
  return SENSITIVE_KEY_SUBSTRINGS.some((s) => k.includes(s.replace(/_/g, '')));
}

/**
 * Deep-clone plain JSON-like structures and redact known sensitive keys (**W16** / **S5**).
 * Cycles are broken by replacing with `[Circular]`. Max depth avoids runaway graphs.
 */
export function redactSensitivePlainJson(value: unknown, maxDepth = 8): unknown {
  const seen = new WeakSet<object>();

  function walk(v: unknown, depth: number): unknown {
    if (depth > maxDepth) return '[max-depth]';
    if (v === null || typeof v === 'boolean' || typeof v === 'number') return v;
    if (typeof v === 'string') return v;
    if (typeof v !== 'object') return undefined;
    if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1));
    if (seen.has(v)) return '[Circular]';
    seen.add(v);
    const o = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(o)) {
      if (isSensitiveKey(key)) {
        out[key] = REDACTED;
      } else {
        out[key] = walk(val, depth + 1);
      }
    }
    return out;
  }

  return walk(value, 0);
}
