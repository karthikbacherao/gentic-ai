import { AGENT_MEM_SPACES_V1 } from '@/cms/agent-mem-spaces';
import { mapsFromSpaceEntries } from '@/cms/build-mem-space-resolver';

export type MemSpacesApiPayload = {
  enforceSpaceAllowlist: boolean;
  /** CMS-derived names for **`tenantId`** — tenant-specific row else `*` wildcard. Sorted. */
  spaces: string[];
};

/**
 * Read-only catalogue for operators (**`GET /api/mem/spaces`**): always reflects CMS regardless of Stub vs Allowlist resolver.
 */
export function getMemSpacesApiPayload(opts: {
  tenantId: string;
  enforceSpaceAllowlist: boolean;
}): MemSpacesApiPayload {
  const { tenantExact, wildcardSpaces } = mapsFromSpaceEntries(AGENT_MEM_SPACES_V1.entries);
  const explicit = tenantExact.get(opts.tenantId);
  let spaces: string[];
  if (explicit?.size) {
    spaces = [...explicit].sort((a, b) => a.localeCompare(b));
  } else if (wildcardSpaces?.size) {
    spaces = [...wildcardSpaces].sort((a, b) => a.localeCompare(b));
  } else {
    spaces = [];
  }

  return {
    enforceSpaceAllowlist: opts.enforceSpaceAllowlist,
    spaces,
  };
}
