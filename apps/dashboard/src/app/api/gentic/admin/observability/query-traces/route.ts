import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { loadGenticQueryTraces } from '@/lib/gentic/admin/observability-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50;
  const traces = await loadGenticQueryTraces(auth.tenantId, limit);

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    traces,
  });
}
