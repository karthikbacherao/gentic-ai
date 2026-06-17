import { NextRequest, NextResponse } from 'next/server';
import { isGenticTenantId } from '@/lib/gentic/constants';
import { resolveGenticAdminSession, type GenticAdminSession } from '@/lib/gentic/admin-session';

export async function requireGenticAdminSession(
  request: NextRequest,
): Promise<GenticAdminSession | NextResponse> {
  const session = await resolveGenticAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  if (!isGenticTenantId(session.tenantId)) {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }
  return session;
}

export function isGenticAuthFailure(
  value: GenticAdminSession | NextResponse,
): value is NextResponse {
  return value instanceof NextResponse;
}
