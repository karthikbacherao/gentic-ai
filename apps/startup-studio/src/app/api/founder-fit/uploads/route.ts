import { NextRequest, NextResponse } from 'next/server';
import {
  prereqJson,
  requireProfileUploadWritable,
} from '@/lib/founder-fit/prerequisites';
import { uploadFounderBlob } from '@/lib/founder-fit/storage/blob-storage';
import { createUploadRecord } from '@/lib/founder-fit/uploads/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const gate = await requireProfileUploadWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'file is required' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller' }, { status: 400 });
  }

  const filename = file.name || 'resume.bin';
  const lower = filename.toLowerCase();
  if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
    return NextResponse.json({ error: 'Only PDF or DOCX files are supported' }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const provisionalKey = `${user.tenantId}/${user.userId}/${crypto.randomUUID()}/${filename}`;

  try {
    await uploadFounderBlob({
      storageKey: provisionalKey,
      body: bytes,
      mimeType: file.type || 'application/octet-stream',
    });
  } catch (error) {
    console.error('uploadFounderBlob failed', error);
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
      parseStatus: record.parseStatus,
      storageKey: record.storageKey,
    },
  });
}
