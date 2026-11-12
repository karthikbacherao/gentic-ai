import { NextRequest, NextResponse } from 'next/server';
import { sessionResponse } from '@/lib/auth/cookies';
import { signUp } from '@/lib/auth/service';
import { resolveAppTenantId } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON', code: 'invalid_json' }, { status: 400 });
  }

  const payload = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const tenantId =
    typeof payload.tenantId === 'string' && payload.tenantId.trim()
      ? payload.tenantId
      : resolveAppTenantId();
  const email = typeof payload.email === 'string' ? payload.email : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const name = typeof payload.name === 'string' ? payload.name : undefined;

  const result = await signUp({ tenantId, email, password, name });
  if ('error' in result) {
    const status =
      result.code === 'email_taken'
        ? 409
        : result.code === 'invalid_email' || result.code === 'weak_password'
          ? 400
          : result.code === 'invalid_tenant'
            ? 400
            : 400;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  return sessionResponse({ user: result.user }, result.token, 201);
}
