import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  jobId: z.string().optional(),
  sourceDocumentId: z.string().optional(),
}).refine((v) => Boolean(v.jobId || v.sourceDocumentId), {
  message: 'jobId or sourceDocumentId is required',
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  let sourceDocumentId = parsed.data.sourceDocumentId;
  if (!sourceDocumentId && parsed.data.jobId) {
    const job = await prisma.askbIngestJob.findFirst({
      where: { id: parsed.data.jobId, tenantId: session.tenantId },
      select: { payload: true },
    });
    if (!job) {
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }
    const payload = job.payload as Record<string, unknown> | null;
    sourceDocumentId =
      (typeof payload?.sourceDocumentId === 'string' && payload.sourceDocumentId) ||
      (typeof payload?.documentId === 'string' && payload.documentId) ||
      undefined;
    if (!sourceDocumentId) {
      return NextResponse.json(
        { success: false, error: 'Job has no linked source document' },
        { status: 400 },
      );
    }
  }

  const ks = knowledgeSourceBaseUrl();
  const res = await fetch(`${ks}/api/ingest/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tenantId: session.tenantId,
      userId: session.userId,
      sourceDocumentId,
      force: true,
    }),
  });

  const json = await res.json();
  return NextResponse.json(
    { success: res.ok, sourceDocumentId, ...json },
    { status: res.status },
  );
}
