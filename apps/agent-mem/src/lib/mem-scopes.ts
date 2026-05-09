/**
 * Capability strings for Phase 1 debug REST (`AGENT_MEM_ALLOWED_SCOPES`).
 * Registry-minted tokens can map to the same vocabulary later.
 */
export const MEM_SCOPE = {
  WILDCARD: 'mem:*',
  READ: 'mem:read',
  WRITE: 'mem:write',
  QUERY: 'mem:query',
  DELETE_USER: 'mem:delete:user',
  SWEEP: 'mem:sweep',
} as const;

/** Deployments omit `AGENT_MEM_ALLOWED_SCOPES` → full access for the lone API token. */
export function defaultMemScopes(): Set<string> {
  return new Set<string>([MEM_SCOPE.WILDCARD]);
}

export function parseMemAllowedScopes(csv: string | undefined): Set<string> {
  if (csv === undefined || csv.trim() === '') return defaultMemScopes();
  const parts = csv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(parts.length > 0 ? parts : [MEM_SCOPE.WILDCARD]);
}

/** When `required` has multiple entries, caller needs every listed scope (AND). */
export function scopesAllow(granted: Set<string>, required: readonly string[]): boolean {
  if (granted.has(MEM_SCOPE.WILDCARD)) return true;
  return required.every((r) => granted.has(r));
}

/**
 * Applies **`AGENT_MEM_ALLOWED_SCOPES`** as a deployment ceiling when auth is JWT-claims-based.
 *
 * - If ceiling is **`mem:*`**, JWT may grant **`mem:*`** or narrower scopes verbatim.
 * - If ceiling lists concrete scopes (no **`mem:*`**), a JWT proclaiming **`mem:*`** is treated as granting **exactly**
 *   the deployment ceiling keys (not platform-wide **`mem:*`**).
 */
export function scopesAfterDeploymentCeiling(jwtGranted: Set<string>, ceiling: Set<string>): Set<string> | null {
  if (ceiling.has(MEM_SCOPE.WILDCARD)) {
    if (jwtGranted.has(MEM_SCOPE.WILDCARD)) return new Set([MEM_SCOPE.WILDCARD]);
    return jwtGranted.size > 0 ? new Set(jwtGranted) : null;
  }
  if (jwtGranted.has(MEM_SCOPE.WILDCARD)) return new Set(ceiling);
  const out = new Set<string>();
  for (const s of jwtGranted) {
    if (ceiling.has(s)) out.add(s);
  }
  return out.size > 0 ? out : null;
}

/** Parse OAuth-style **`scope`**, **`scopes`**, or comma lists into token strings (no trimming contract inside values). */
export function scopesClaimToSet(payload: Record<string, unknown>): Set<string> {
  const fromArray = payload.scopes ?? payload.permissions;
  if (Array.isArray(fromArray)) {
    const s = new Set<string>();
    for (const x of fromArray) {
      if (typeof x === 'string' && x.trim()) s.add(x.trim());
    }
    if (s.size > 0) return s;
  }
  for (const key of ['scope', 'scopes', 'scp'] as const) {
    const v = payload[key];
    if (typeof v === 'string' && v.trim()) {
      return new Set(
        v
          .split(/[\s,]+/)
          .map((t) => t.trim())
          .filter(Boolean),
      );
    }
  }
  return new Set([MEM_SCOPE.WILDCARD]);
}

