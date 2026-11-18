import { NextRequest, NextResponse } from 'next/server';
import { authorizeMvpAppService } from '@/lib/mvp-apps/auth';
import { advanceMvpApp } from '@/lib/mvp-apps/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  if (!authorizeMvpAppService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  let until: 'implement' | 'publish' = 'implement';
  try {
    const body = (await request.json().catch(() => ({}))) as { until?: string };
    if (body.until === 'publish') until = 'publish';
  } catch {
    // empty body ok
  }

  const result = await advanceMvpApp(id, { until });
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    success: true,
    app: result.app,
    message: result.message,
  });
}
