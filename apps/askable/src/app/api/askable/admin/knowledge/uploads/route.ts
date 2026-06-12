import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';
import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ success: false, error: 'file is required' }, { status: 400 });
  }

  const requestedTenantId = form.get('tenantId');
  const tenantId =
    typeof requestedTenantId === 'string' && requestedTenantId.trim()
      ? requestedTenantId.trim()
      : session.tenantId;

  try {
    await assertUserMayAccessTenant(tenantId, session.userId, session.email);
  } catch {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

  const outbound = new FormData();
  outbound.append('file', file);
  outbound.append('tenantId', tenantId);
  outbound.append('userId', session.userId);
  const collectionId = form.get('knowledgeCollectionId');
  const collectionKey = form.get('collectionKey');
  const collectionName = form.get('collectionName');
  if (typeof collectionId === 'string' && collectionId.trim()) {
    outbound.append('knowledgeCollectionId', collectionId.trim());
  }
  if (typeof collectionKey === 'string' && collectionKey.trim()) {
    outbound.append('collectionKey', collectionKey.trim());
  }
  if (typeof collectionName === 'string' && collectionName.trim()) {
    outbound.append('collectionName', collectionName.trim());
  }

  const ks = knowledgeSourceBaseUrl();
  const res = await fetch(`${ks}/api/ingest/uploads`, {
    method: 'POST',
    body: outbound,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { success: false, error: (json as { error?: string }).error ?? 'Upload failed' },
      { status: res.status },
    );
  }

  const ingestJobId =
    typeof (json as { ingestJob?: { id?: string } }).ingestJob?.id === 'string'
      ? (json as { ingestJob: { id: string } }).ingestJob.id
      : null;

  let workflow: Record<string, unknown> | null = null;
  if (ingestJobId) {
    const wfRes = await fetch(
      `${ks}/api/ingest/jobs/${encodeURIComponent(ingestJobId)}/workflow?tenantId=${encodeURIComponent(tenantId)}`,
      { method: 'POST' },
    );
    workflow = (await wfRes.json().catch(() => ({}))) as Record<string, unknown>;
    if (!wfRes.ok || workflow.started === false) {
      return NextResponse.json(
        {
          success: true,
          tenantId,
          ...json,
          workflow,
          warning:
            typeof workflow.error === 'string'
              ? `File stored but ingest workflow did not start: ${workflow.error}`
              : 'File stored but ingest workflow did not start. Use Re-ingest on the jobs table to retry.',
        },
        { status: 201 },
      );
    }
  }

  return NextResponse.json({ success: true, tenantId, ...json, workflow }, { status: 201 });
}
