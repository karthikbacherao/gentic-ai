import { NextRequest, NextResponse } from 'next/server';
import { authorizeMvpAppService } from '@/lib/mvp-apps/auth';
import { createMvpAppSchema } from '@/lib/mvp-apps/schemas';
import { createMvpApp } from '@/lib/mvp-apps/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;

export async function POST(request: NextRequest) {
  if (!authorizeMvpAppService(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = createMvpAppSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || 'Invalid body' },
      { status: 400 },
    );
  }

  const result = await createMvpApp(parsed.data);
  if (result.ok === false) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({ success: true, app: result.app }, { status: 201 });
}
