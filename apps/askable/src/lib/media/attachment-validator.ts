/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/media/attachment-validator
 */

export type AttachmentKind = 'image' | 'audio' | 'video';

export type AttachmentValidationInput = {
  mimeType: string;
  sizeBytes: number;
  fileName?: string;
};

export type AttachmentValidationResult =
  | { ok: true; kind: AttachmentKind; normalizedMimeType: string }
  | { ok: false; reason: string; code: 'invalid_mime' | 'size_exceeded' | 'invalid_size' };

export const DEFAULT_ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;

const MIME_KIND_MAP: Record<string, AttachmentKind> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'audio/wav': 'audio',
  'audio/mpeg': 'audio',
  'audio/webm': 'audio',
  'video/mp4': 'video',
  'video/webm': 'video',
};

export function resolveAttachmentKind(mimeType: string): AttachmentKind | null {
  const normalized = mimeType.trim().toLowerCase();
  return MIME_KIND_MAP[normalized] ?? null;
}

export function validateAttachment(
  input: AttachmentValidationInput,
  options: { maxBytes?: number } = {},
): AttachmentValidationResult {
  const normalizedMimeType = input.mimeType.trim().toLowerCase();
  const kind = resolveAttachmentKind(normalizedMimeType);
  if (!kind) {
    return {
      ok: false,
      code: 'invalid_mime',
      reason: `Unsupported attachment MIME type: ${input.mimeType}`,
    };
  }

  const size = Number(input.sizeBytes);
  if (!Number.isFinite(size) || size <= 0) {
    return {
      ok: false,
      code: 'invalid_size',
      reason: 'Attachment size must be a positive number of bytes',
    };
  }

  const maxBytes = options.maxBytes ?? DEFAULT_ATTACHMENT_MAX_BYTES;
  if (size > maxBytes) {
    return {
      ok: false,
      code: 'size_exceeded',
      reason: `Attachment exceeds maximum allowed size (${maxBytes} bytes)`,
    };
  }

  return {
    ok: true,
    kind,
    normalizedMimeType,
  };
}
