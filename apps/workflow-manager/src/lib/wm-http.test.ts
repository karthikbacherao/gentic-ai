import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { getCorrelationId, getIdempotencyKey, requireTenantIdParam } from './wm-http';

describe('wm-http', () => {
  it('getCorrelationId uses header when present', () => {
    const req = new NextRequest('http://localhost/api', {
      headers: { 'x-correlation-id': '  abc-123  ' },
    });
    expect(getCorrelationId(req)).toBe('abc-123');
  });

  it('getCorrelationId generates UUID when header missing', () => {
    const req = new NextRequest('http://localhost/api');
    const id = getCorrelationId(req);
    expect(id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('getIdempotencyKey returns trimmed header or undefined', () => {
    expect(
      getIdempotencyKey(
        new NextRequest('http://localhost/', { headers: { 'idempotency-key': '  k1  ' } }),
      ),
    ).toBe('k1');
    expect(getIdempotencyKey(new NextRequest('http://localhost/'))).toBeUndefined();
  });

  it('requireTenantIdParam returns tenant or null', () => {
    expect(requireTenantIdParam(new URLSearchParams('tenantId=acme'))).toBe('acme');
    expect(requireTenantIdParam(new URLSearchParams('tenantId=%20%20'))).toBeNull();
    expect(requireTenantIdParam(new URLSearchParams())).toBeNull();
  });
});
