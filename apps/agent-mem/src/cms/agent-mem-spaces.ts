/**
 * Operator-editable AgentMem **space-name** allowlists (aligned to design §2 regions / namespaces).
 * When **`AGENT_MEM_ENFORCE_SPACE_ALLOWLIST`** is on, **`spaceName`** on writes/queries must match for that tenant (or `*` fallback).
 */

export type AgentMemSpaceAllowlistEntry = {
  /** Exact `X-Tenant-Id`; use `"*"` as default rows for tenants without a dedicated row. */
  tenantPattern: string;
  /** Distinct **`MemNode.spaceName`** values permitted for REST + retrieval paths. */
  spaceNames: string[];
};

/** Increase `version` when changing shape so operators can correlate deploys with config blobs. */
export const AGENT_MEM_SPACES_V1 = {
  version: 1,
  entries: [
    {
      tenantPattern: '*',
      spaceNames: [
        'session:short-term',
        'session:working',
        'conversation:summary',
        'conversation:distilled',
        'profile:preferences',
        'long-term:profile',
        'workspace:general',
      ],
    },
  ],
} satisfies { version: number; entries: AgentMemSpaceAllowlistEntry[] };
