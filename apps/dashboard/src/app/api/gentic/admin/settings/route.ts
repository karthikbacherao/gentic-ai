import { NextRequest, NextResponse } from 'next/server';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { saveGenticOperatorSettings, loadGenticOperatorSettings } from '@/lib/gentic/admin/settings-service';
import type { GenticOperatorSettings } from '@/lib/gentic/settings/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const settings = await loadGenticOperatorSettings(auth.tenantId);
  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    settings,
  });
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  let body: Partial<GenticOperatorSettings>;
  try {
    body = (await request.json()) as Partial<GenticOperatorSettings>;
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
    return NextResponse.json({ success: false, error: 'No settings provided' }, { status: 400 });
  }

  const settings = await saveGenticOperatorSettings(auth.tenantId, body);
  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    settings,
  });
}
