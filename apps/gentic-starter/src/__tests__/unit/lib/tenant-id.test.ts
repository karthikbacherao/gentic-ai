import { describe, expect, it } from 'vitest';
import { tenantIdToSchemaName, validateTenantId } from '@/lib/db/tenant-id';

describe('tenant id validation', () => {
  it('accepts the app tenant and maps it to gentic_starter', () => {
    const result = validateTenantId('gentic-starter', { expectedSchemaName: 'gentic_starter' });
    expect(result).toEqual({
      ok: true,
      tenantId: 'gentic-starter',
      schemaName: 'gentic_starter',
    });
  });

  it('accepts a non-conflicting customer tenant', () => {
    const result = validateTenantId('acme-ops');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.schemaName).toBe('acme_ops');
    }
  });

  it('rejects reserved and other-app tenant ids', () => {
    expect(validateTenantId('askable').ok).toBe(false);
    expect(validateTenantId('public').ok).toBe(false);
    expect(validateTenantId('gentic-dashboard').ok).toBe(false);
    expect(validateTenantId('dashboard').code).toBe('reserved');
  });

  it('rejects ids whose schema would collide', () => {
    expect(tenantIdToSchemaName('gentic-dashboard')).toBe('gentic_dashboard');
    const result = validateTenantId('agent-mem');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('reserved');
    }
  });

  it('rejects invalid format', () => {
    expect(validateTenantId('1nope').code).toBe('invalid_format');
    expect(validateTenantId('Has Caps').code).toBe('invalid_format');
  });

  it('rejects schema mismatch for the configured app schema', () => {
    const result = validateTenantId('gentic-starter', { expectedSchemaName: 'someone_else' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('schema_mismatch');
    }
  });
});
