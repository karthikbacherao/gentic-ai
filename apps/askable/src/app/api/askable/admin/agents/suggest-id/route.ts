import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { suggestUniqueAgentId } from '@/lib/admin/agent-id';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const name = request.nextUrl.searchParams.get('name') ?? '';
  const suggestion = await suggestUniqueAgentId(name);

  return NextResponse.json({ success: true, ...suggestion });
}
