import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';

export function getCorrelationId(request: NextRequest): string {
  const h = request.headers.get('x-correlation-id')?.trim();
  return h && h.length > 0 ? h : randomUUID();
}

export function getIdempotencyKey(request: NextRequest): string | undefined {
  const h = request.headers.get('idempotency-key')?.trim();
  return h && h.length > 0 ? h : undefined;
}

export function requireTenantIdParam(searchParams: URLSearchParams): string | null {
  const t = searchParams.get('tenantId')?.trim();
  return t && t.length > 0 ? t : null;
}
