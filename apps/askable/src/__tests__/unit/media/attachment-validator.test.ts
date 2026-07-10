/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — attachment validator (P2-U01, P2-U02).
 */

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ATTACHMENT_MAX_BYTES,
  validateAttachment,
} from '@/lib/media/attachment-validator';

describe('attachment-validator (Phase 2)', () => {
  it('P2-U01: accepts allowlisted MIME types', () => {
    const accepted = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'audio/wav',
      'audio/mpeg',
      'audio/webm',
      'video/mp4',
      'video/webm',
    ];

    for (const mimeType of accepted) {
      const result = validateAttachment({ mimeType, sizeBytes: 1024, fileName: 'x' });
      expect(result.ok).toBe(true);
    }
  });

  it('P2-U01: rejects disallowed MIME types', () => {
    const result = validateAttachment({
      mimeType: 'application/x-msdownload',
      sizeBytes: 1024,
      fileName: 'malware.exe',
    });
    expect(result).toMatchObject({ ok: false, code: 'invalid_mime' });
  });

  it('P2-U02: rejects attachments larger than 20MB cap', () => {
    const result = validateAttachment({
      mimeType: 'video/mp4',
      sizeBytes: DEFAULT_ATTACHMENT_MAX_BYTES + 1,
      fileName: 'huge.mp4',
    });
    expect(result).toMatchObject({ ok: false, code: 'size_exceeded' });
  });
});
