import { NextRequest, NextResponse } from 'next/server';
import { suggestUniqueAgentId } from '@/lib/gentic/admin/agent-id';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const name = request.nextUrl.searchParams.get('name') ?? '';
  const suggestion = await suggestUniqueAgentId(name);

  return NextResponse.json({ success: true, ...suggestion });
}
