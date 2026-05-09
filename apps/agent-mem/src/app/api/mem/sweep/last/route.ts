import { NextResponse } from 'next/server';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getRedis } from '@/lib/redis';
import { loadLastSweepRun } from '@/lib/sweep-checkpoint-redis';

/** Last persisted **`recency_decay:v1`** run for **`X-Tenant-Id` + `userId`** (operator UI + automation polling). */
export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId')?.trim();
  if (!userId) {
    return NextResponse.json({ error: 'Missing userId query parameter' }, { status: 400 });
  }

  const record = await loadLastSweepRun(getRedis(), auth.tenantId, userId);
  if (!record) {
    return NextResponse.json({ record: null }, { status: 404 });
  }
  return NextResponse.json({ record });
}
