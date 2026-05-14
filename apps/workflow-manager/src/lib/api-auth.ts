import { NextResponse, type NextRequest } from 'next/server';
import { getWorkflowManagerApiToken, requireAuthForRead } from '@/lib/env';

function bearerToken(request: NextRequest): string | null {
  const h = request.headers.get('authorization');
  if (!h?.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim() || null;
}

export function assertCanMutate(request: NextRequest): NextResponse | null {
  const expected = getWorkflowManagerApiToken();
  if (!expected) return null;
  const got = bearerToken(request);
  if (got !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

export function assertCanRead(request: NextRequest): NextResponse | null {
  if (!requireAuthForRead()) return null;
  return assertCanMutate(request);
}
