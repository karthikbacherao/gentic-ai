import { NextRequest, NextResponse } from 'next/server';
import { parseFounderResume } from '@/lib/founder-fit/parse/resume';
import {
  prereqJson,
  requireProfileUploadWritable,
} from '@/lib/founder-fit/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Extract + structure a resume upload. Always returns 200 when authenticated
 * so parse failure never blocks the founder flow.
 */
export async function POST(request: NextRequest) {
  const gate = await requireProfileUploadWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const uploadId =
    typeof body === 'object' && body && 'uploadId' in body
      ? String((body as { uploadId: unknown }).uploadId || '')
      : '';
  if (!uploadId) {
    return NextResponse.json({ error: 'uploadId is required' }, { status: 400 });
  }

  const result = await parseFounderResume({
    tenantId: user.tenantId,
    userId: user.userId,
    uploadId,
  });

  return NextResponse.json({
    ok: true,
    uploadId: result.uploadId,
    parseStatus: result.parseStatus,
    extract: result.extract,
    model: result.model,
    error: result.error ?? null,
  });
}
