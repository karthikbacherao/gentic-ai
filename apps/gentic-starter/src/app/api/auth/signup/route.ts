import { NextRequest, NextResponse } from 'next/server';
import { jsonError } from '@/lib/api/errors';
import { sessionResponse } from '@/lib/auth/cookies';
import { signUp } from '@/lib/auth/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'invalid_json', 'Request body must be JSON');
  }

  const payload = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const tenantId = typeof payload.tenantId === 'string' ? payload.tenantId : '';
  const email = typeof payload.email === 'string' ? payload.email : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const name = typeof payload.name === 'string' ? payload.name : '';

  const result = await signUp({ tenantId, email, password, name });
  if ('error' in result) {
    const status = result.code === 'user_exists' ? 409 : 400;
    return jsonError(status, result.code, result.error);
  }

  if ('token' in result && result.token) {
    return sessionResponse({ user: result.user }, result.token, 201);
  }
  return NextResponse.json({ user: result.user }, { status: 201 });
}
