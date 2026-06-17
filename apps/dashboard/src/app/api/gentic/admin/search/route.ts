import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { searchGenticOperatorResources } from '@/lib/gentic/admin/search-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const q = request.nextUrl.searchParams.get('q') ?? '';
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '20', 10) || 20;

  const results = await searchGenticOperatorResources(auth.tenantId, q, limit);

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    query: q,
    results,
  });
}
