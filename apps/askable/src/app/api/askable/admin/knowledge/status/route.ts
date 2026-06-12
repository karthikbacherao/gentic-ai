import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';
import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const querySchema = z.object({
  jobId: z.string().min(1),
  tenantId: z.string().min(1).optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const jobId = request.nextUrl.searchParams.get('jobId')?.trim();
  const requestedTenantId = request.nextUrl.searchParams.get('tenantId')?.trim();
  const parsed = querySchema.safeParse({ jobId, tenantId: requestedTenantId || undefined });
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'jobId is required' }, { status: 400 });
  }

  const tenantId = parsed.data.tenantId || session.tenantId;

  try {
    await assertUserMayAccessTenant(tenantId, session.userId, session.email);
  } catch {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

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
