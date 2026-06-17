import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { knowledgeSourceBaseUrl } from '@/lib/gentic/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
  jobId: z.string().min(1),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const jobId = request.nextUrl.searchParams.get('jobId')?.trim();
  const parsed = querySchema.safeParse({ jobId });
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'jobId is required' }, { status: 400 });
  }

  const tenantId = auth.tenantId;
  const ks = knowledgeSourceBaseUrl();
  const url = new URL(`${ks}/api/ingest/status`);
  url.searchParams.set('tenantId', tenantId);
  url.searchParams.set('jobId', parsed.data.jobId);

  try {
    const res = await fetch(url.toString(), { method: 'GET' });
    const json = await res.json().catch(() => ({}));
    return NextResponse.json(json, { status: res.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Knowledge service unreachable';
    return NextResponse.json(
      { success: false, error: `Failed to reach knowledge service: ${message}` },
      { status: 502 },
    );
  }
}
