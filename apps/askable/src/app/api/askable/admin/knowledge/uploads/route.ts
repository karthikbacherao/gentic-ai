import { NextRequest, NextResponse } from 'next/server';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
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

  const outbound = new FormData();
  outbound.append('file', file);
  outbound.append('tenantId', session.tenantId);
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

  const json = await res.json();
  if (!res.ok) {
    return NextResponse.json(
      { success: false, error: json.error ?? 'Upload failed' },
      { status: res.status },
    );
  }

  return NextResponse.json({ success: true, ...json });
}
