import { describe, expect, it } from 'vitest';
import { AGENT_MEM_SPACES_V1 } from '@/cms/agent-mem-spaces';
import { getMemSpacesApiPayload } from './mem-spaces-list';

describe('getMemSpacesApiPayload', () => {
  it('uses wildcard when tenant-specific row absent', () => {
    expect(getMemSpacesApiPayload({ tenantId: 'unknown-tenant', enforceSpaceAllowlist: false }).spaces).toContain(
      'session:short-term'
    );
  });

  it('returns deterministic sort', () => {
    const stars = AGENT_MEM_SPACES_V1.entries.find((e) => e.tenantPattern === '*')?.spaceNames ?? [];
    const sorted = [...stars].sort((a, b) => a.localeCompare(b));
    expect(getMemSpacesApiPayload({ tenantId: 'any', enforceSpaceAllowlist: true }).spaces).toEqual(sorted);
  });
});
