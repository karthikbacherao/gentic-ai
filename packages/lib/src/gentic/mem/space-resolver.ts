import type { MemCaller } from './policy';

/**
 * Resolves allowed spaces per caller (stub until tenant CMS declares bindings).
 */
export interface MemSpaceResolver {
  resolveAllowedSpaces(tenantId: string, caller: MemCaller): Set<string>;
  assertSpaceAllowed(spaceName: string, tenantId: string, caller: MemCaller): void;
}

/** Thrown when **`spaceName`** is outside the CMS allowlist (enforcement optional per deployment). */
export class MemSpaceError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'MemSpaceError';
  }
}

/** Phase 1: allow all tenant spaces; tighten per tenant CMS config later. */
export class StubMemSpaceResolver implements MemSpaceResolver {
  resolveAllowedSpaces(_tenantId: string, _caller: MemCaller): Set<string> {
    return new Set();
  }

  assertSpaceAllowed(_spaceName: string, _tenantId: string, _caller: MemCaller): void {}
}

/**
 * Enforces a static allowlist keyed by **`tenantId`**, optionally falling back to a global (`*`) CMS row.
 */
export class AllowlistMemSpaceResolver implements MemSpaceResolver {
  constructor(
    private readonly tenantSpaces: ReadonlyMap<string, ReadonlySet<string>>,
    private readonly wildcardSpaces: ReadonlySet<string> | null
  ) {}

  resolveAllowedSpaces(tenantId: string, _caller: MemCaller): Set<string> {
    const exact = this.tenantSpaces.get(tenantId);
    if (exact && exact.size > 0) return new Set(exact);
    if (this.wildcardSpaces && this.wildcardSpaces.size > 0) return new Set(this.wildcardSpaces);
    return new Set<string>();
  }

  assertSpaceAllowed(spaceName: string, tenantId: string, caller: MemCaller): void {
    if (!spaceName.trim()) {
      throw new MemSpaceError('INVALID_SPACE_NAME', 'spaceName is required');
    }
    const allowed = this.resolveAllowedSpaces(tenantId, caller);
    if (!allowed.has(spaceName)) {
      throw new MemSpaceError(
        'SPACE_NOT_ALLOWED',
        `spaceName "${spaceName}" is not allowed for tenant "${tenantId}"`
      );
    }
  }
}
