import { NextRequest, NextResponse } from 'next/server';
import { uploadFounderBlob } from '@/lib/founder-fit/storage/blob-storage';
import { createUploadRecord } from '@/lib/founder-fit/uploads/store';
import {
  prereqJson,
  requireSufficiencyWritable,
} from '@/lib/market-research/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXT = ['.csv', '.png', '.jpg', '.jpeg', '.webp', '.pdf', '.txt'];

function hasAllowedExtension(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ALLOWED_EXT.some((ext) => lower.endsWith(ext));
}

/** Stage 3 attachment upload: CSV tallies / screenshots / worksheet exports. */
export async function POST(request: NextRequest) {
  const gate = await requireSufficiencyWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const form = await request.formData();
  const file = form.get('file');
  const taskId =
    typeof form.get('taskId') === 'string' ? String(form.get('taskId')) : undefined;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'file is required' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller' }, { status: 400 });
  }

  const filename = file.name || 'attachment.bin';
  if (!hasAllowedExtension(filename)) {
    return NextResponse.json(
      { error: 'Allowed: CSV, PNG, JPG, WEBP, PDF, TXT' },
      { status: 400 },
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const provisionalKey = `market-research/${user.tenantId}/${user.userId}/${crypto.randomUUID()}/${filename}`;

  try {
    await uploadFounderBlob({
      storageKey: provisionalKey,
      body: bytes,
      mimeType: file.type || 'application/octet-stream',
    });
  } catch (error) {
    console.error('market-research uploadFounderBlob failed', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 },
    );
  }

  const record = await createUploadRecord({
    tenantId: user.tenantId,
    userId: user.userId,
    filename,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    storageKey: provisionalKey,
  });

  return NextResponse.json({
    upload: {
      id: record.id,
      filename: record.filename,
      sizeBytes: record.sizeBytes,
      storageKey: record.storageKey,
      taskId: taskId || null,
    },
  });
}
