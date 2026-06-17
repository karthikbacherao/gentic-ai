import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { loadGenticActivityLogs } from '@/lib/gentic/admin/observability-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const agentId = request.nextUrl.searchParams.get('agentId') ?? undefined;
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '100', 10) || 100;

  const activity = await loadGenticActivityLogs(auth.tenantId, { agentId, limit });

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    activity,
  });
}
