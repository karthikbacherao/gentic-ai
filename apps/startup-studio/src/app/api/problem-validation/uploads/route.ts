import { NextRequest, NextResponse } from 'next/server';
import { uploadFounderBlob } from '@/lib/founder-fit/storage/blob-storage';
import { createUploadRecord } from '@/lib/founder-fit/uploads/store';
import {
  extractPlainTextFromBytes,
  isAllowedInterviewFilename,
} from '@/lib/problem-validation/extract/interview-source';
import {
  prereqJson,
  requireBoardMutable,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024;

/** Interview notes/transcript or workflow artifact upload. */
export async function POST(request: NextRequest) {
  const gate = await requireBoardMutable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const form = await request.formData();
  const file = form.get('file');
  const purpose =
    typeof form.get('purpose') === 'string' ? String(form.get('purpose')) : 'interview_source';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'file is required' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be 10MB or smaller' }, { status: 400 });
  }

  const filename = file.name || 'interview.txt';
  if (purpose === 'interview_source' && !isAllowedInterviewFilename(filename)) {
    return NextResponse.json(
      { error: 'Allowed: .txt, .md, .vtt, .docx, .pdf, .csv' },
      { status: 400 },
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const storageKey = `problem-validation/${user.tenantId}/${user.userId}/${crypto.randomUUID()}/${filename}`;

  try {
    await uploadFounderBlob({
      storageKey,
      body: bytes,
      mimeType: file.type || 'application/octet-stream',
    });
  } catch (error) {
    console.error('problem-validation uploadFounderBlob failed', error);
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
    storageKey,
  });

  let extractedPlainText: string | undefined;
  let parseError: string | undefined;
  let suggestPaste = false;
  if (purpose === 'interview_source') {
    const parsed = extractPlainTextFromBytes({
      filename,
      bytes,
      mimeType: file.type,
    });
    if (parsed.ok === true) {
      extractedPlainText = parsed.text;
    } else {
      parseError = parsed.error;
      suggestPaste = parsed.suggestPaste;
    }
  }

  return NextResponse.json({
    upload: {
      id: record.id,
      filename: record.filename,
      sizeBytes: record.sizeBytes,
      storageKey: record.storageKey,
      purpose,
      extractedPlainText: extractedPlainText || null,
      parseError: parseError || null,
      suggestPaste,
    },
  });
}
