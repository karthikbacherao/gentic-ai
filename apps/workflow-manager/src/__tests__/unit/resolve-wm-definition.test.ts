import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFindUnique = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askableWmDefinition: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

import { resolveWmDefinitionForInstance } from '@/lib/resolve-wm-definition';

describe('resolveWmDefinitionForInstance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns tenant-specific definition when present', async () => {
    const tenantDef = { id: 'def-1', tenantId: 'askable-user-1' };
    mockFindUnique.mockResolvedValueOnce(tenantDef);

    const result = await resolveWmDefinitionForInstance({
      tenantId: 'askable-user-1',
      definitionKey: 'knowledge.ingest.page',
      definitionVersion: 'v1',
    });

    expect(result).toBe(tenantDef);
    expect(mockFindUnique).toHaveBeenCalledTimes(1);
  });

  it('falls back to default tenant bindings for knowledge system definitions', async () => {
    const defaultDef = { id: 'def-default', tenantId: 'genticGlobalConfig' };
    mockFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(defaultDef);

    const result = await resolveWmDefinitionForInstance({
      tenantId: 'askable-user-1',
      definitionKey: 'knowledge.ingest.page',
      definitionVersion: 'v1',
    });

    expect(result).toBe(defaultDef);
    expect(mockFindUnique).toHaveBeenCalledTimes(2);
    expect(mockFindUnique.mock.calls[1][0].where.askable_wm_def_tenant_key_version.tenantId).toBe(
      'genticGlobalConfig',
    );
  });
});
