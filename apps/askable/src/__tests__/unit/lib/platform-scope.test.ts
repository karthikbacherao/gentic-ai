import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { bindPlatformScope } from '@/lib/platform/scope';
import {
  defaultSchemaForTenant,
  tenantIdToSchemaName,
  validatePlatformScope,
} from '@/lib/platform/schema';

describe('platform scope', () => {
  it('maps askable workspaces to public schema', () => {
    expect(defaultSchemaForTenant('askable-abc123')).toBe('public');
    expect(tenantIdToSchemaName('gentic-starter')).toBe('gentic_starter');
  });

  it('validates askable tenant requires public schema', () => {
    expect(validatePlatformScope('askable-abc', 'public').ok).toBe(true);
    const bad = validatePlatformScope('askable-abc', 'gentic_starter');
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.code).toBe('askable_schema');
    }
  });

  it('validates product tenant schema mapping', () => {
    const ok = validatePlatformScope('gentic-starter', 'gentic_starter');
    expect(ok.ok).toBe(true);

    const mismatch = validatePlatformScope('gentic-starter', 'public');
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) {
      expect(mismatch.code).toBe('schema_mismatch');
    }
  });

  it('binds scope from headers when they match the token', () => {
    const request = new NextRequest('http://localhost/api/platform/db/ops', {
      headers: {
        'x-tenant-id': 'askable-abc',
        'x-pg-schema': 'public',
      },
    });

    const bound = bindPlatformScope(request, {
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['db'],
      tokenId: 'test',
    });

    expect(bound.ok).toBe(true);
    if (bound.ok) {
      expect(bound.scope).toMatchObject({
        tenantId: 'askable-abc',
        schemaName: 'public',
      });
    }
  });

  it('rejects header tenant mismatch', () => {
    const request = new NextRequest('http://localhost/api/platform/db/ops', {
      headers: { 'x-tenant-id': 'askable-other' },
    });

    const bound = bindPlatformScope(request, {
      tenantId: 'askable-abc',
      schemaName: 'public',
      userId: 'user-1',
      services: ['db'],
      tokenId: 'test',
    });

    expect(bound.ok).toBe(false);
    if (!bound.ok) {
      expect(bound.code).toBe('scope_mismatch');
    }
  });
});
