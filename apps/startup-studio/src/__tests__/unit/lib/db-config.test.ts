import { describe, expect, it } from 'vitest';
import { resolvePrismaDatabaseUrl } from '@/lib/db/config';

describe('resolvePrismaDatabaseUrl', () => {
  it('adds pgbouncer params for Prisma pooler URLs', () => {
    expect(resolvePrismaDatabaseUrl('postgresql://u:p@host:6543/db')).toBe(
      'postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=1',
    );
  });

  it('does not duplicate existing pgbouncer / connection_limit params', () => {
    expect(
      resolvePrismaDatabaseUrl(
        'postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=5',
      ),
    ).toBe('postgresql://u:p@host:6543/db?pgbouncer=true&connection_limit=5');
  });

  it('returns undefined for empty input', () => {
    expect(resolvePrismaDatabaseUrl(undefined)).toBeUndefined();
    expect(resolvePrismaDatabaseUrl('')).toBeUndefined();
    expect(resolvePrismaDatabaseUrl('   ')).toBeUndefined();
  });
});
