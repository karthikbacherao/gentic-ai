import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { isStarterTenantId, starterTenantIdForUser } from '@/lib/constants';
import { resolveRequestScope } from '@/lib/api/tenant';

describe('tenant helpers', () => {
  it('accepts starter and per-user tenant ids', () => {
    expect(isStarterTenantId('gentic-starter')).toBe(true);
    expect(isStarterTenantId(starterTenantIdForUser('abc'))).toBe(true);
    expect(isStarterTenantId('askable-1')).toBe(false);
  });

  it('reads tenant and user from headers', async () => {
    const request = new NextRequest('http://starter.test/api/items', {
      headers: {
        'x-tenant-id': 'gentic-user-1',
        'x-user-id': 'user-1',
      },
    });

    expect(await resolveRequestScope(request)).toEqual({
      tenantId: 'gentic-user-1',
      userId: 'user-1',
    });
  });

  it('rejects reserved tenant namespaces', async () => {
    const request = new NextRequest('http://starter.test/api/items?tenantId=askable');
    const result = await resolveRequestScope(request);
    expect(result).toMatchObject({
      error: expect.stringMatching(/reserved|conflicts/i),
    });
  });
});
