import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { loadGenticObservabilitySummary } from '@/lib/gentic/admin/observability-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const summary = await loadGenticObservabilitySummary(auth.tenantId);

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    summary,
  });
}
