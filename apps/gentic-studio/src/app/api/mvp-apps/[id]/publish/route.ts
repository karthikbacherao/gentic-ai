import { NextRequest, NextResponse } from 'next/server';
import { authorizeMvpAppService } from '@/lib/mvp-apps/auth';
import { publishMvpApp } from '@/lib/mvp-apps/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  if (!authorizeMvpAppService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  void request;
  const { id } = await params;
  const result = await publishMvpApp(id);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    success: true,
    app: result.app,
    message: result.message,
  });
}
