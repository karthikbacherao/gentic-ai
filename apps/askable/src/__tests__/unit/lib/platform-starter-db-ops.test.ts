import { describe, expect, it } from 'vitest';
import {
  isStarterShapedSchema,
  validateStarterPlatformDbOperation,
} from '@/lib/platform/starter-db-ops';
import { listAllowedDbTables, validatePlatformDbOperation } from '@/lib/platform/db-ops';

describe('starter-shaped platform db schemas', () => {
  it('treats product schemas as starter-shaped, not public', () => {
    expect(isStarterShapedSchema('gentic_starter')).toBe(true);
    expect(isStarterShapedSchema('startup_finance_dashboard')).toBe(true);
    expect(isStarterShapedSchema('public')).toBe(false);
    expect(isStarterShapedSchema('Bad-Schema')).toBe(false);
  });

  it('lists starter tables for finance schema', () => {
    expect(listAllowedDbTables('startup_finance_dashboard')).toEqual([
      'starter-users',
      'starter-sessions',
      'starter-items',
    ]);
  });

  it('accepts starter-* and short table aliases', () => {
    expect(
      validateStarterPlatformDbOperation({
        operation: 'read',
        table: 'users',
        where: { email: 'demo@gentic.in' },
      }).valid,
    ).toBe(true);
    expect(
      validateStarterPlatformDbOperation({
        operation: 'read',
        table: 'starter-users',
        where: { email: 'demo@gentic.in' },
      }).valid,
    ).toBe(true);
    expect(
      validateStarterPlatformDbOperation({
        operation: 'read',
        table: 'crm-users',
        where: { email: 'demo@gentic.in' },
      }).valid,
    ).toBe(true);
    expect(
      validatePlatformDbOperation(
        { operation: 'read', table: 'users', where: { email: 'x' } },
        'startup_finance_dashboard',
      ).valid,
    ).toBe(true);
    expect(
      validatePlatformDbOperation(
        { operation: 'create', table: 'crm-sessions', data: { token: 't', userPk: 'u', expiresAt: new Date().toISOString() } },
        'crm_workflows',
      ).valid,
    ).toBe(true);
  });
});
