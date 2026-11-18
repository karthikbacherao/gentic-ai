import { NextRequest, NextResponse } from 'next/server';
import { authorizeMvpAppService } from '@/lib/mvp-apps/auth';
import { getMvpApp } from '@/lib/mvp-apps/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  if (!authorizeMvpAppService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const result = await getMvpApp(id);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ success: true, app: result.app });
}
