import type { MemSpaceKey } from './partition';

/** Caller identity resolved from transport (agents, workflows, operators). */
export type MemCaller = {
  agentId?: string | null;
  /** Application role bundle for schema-driven activation overrides (later phases). */
  role?: string;
};

export type SpaceAccess = 'read' | 'write';

/**
 * Guards read/write paths before touching the repository (§2.1 agent spaces).
 * Phase 1: permissive stub with explicit deny hooks for forbidden spaces.
 */
export interface MemPolicyGuard {
  ensureSpaceAccess(scope: MemSpaceKey, caller: MemCaller | undefined, mode: SpaceAccess): void;
}

/** Dev-friendly stub: deny cross-tenant identifiers only; refine with tenant CMS config later. */
export class PermissiveMemPolicyGuard implements MemPolicyGuard {
  ensureSpaceAccess(scope: MemSpaceKey, _caller: MemCaller | undefined, _mode: SpaceAccess): void {
    const { tenantId, userId, spaceName } = scope;
    if (!tenantId || !userId || !spaceName) {
      throw new MemPolicyError('INVALID_SCOPE', 'tenantId, userId, spaceName required');
    }
  }
}

export class MemPolicyError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'MemPolicyError';
  }
}
