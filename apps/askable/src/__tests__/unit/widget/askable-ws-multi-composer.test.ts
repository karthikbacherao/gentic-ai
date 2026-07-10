/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — attachment chunk builder/composer upload flow (P2-U10 foundation).
 */

import { describe, expect, it, vi } from 'vitest';

import { buildAttachmentChunkMessages, createAttachmentId } from '@/widget/askable-ws-multi-attachments';

describe('askable-ws-multi composer attachments', () => {
  it('builds chunked attachment messages with stable metadata', async () => {
    const bytes = new Uint8Array(600_000);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = i % 255;
    const file = new File([bytes], 'big.bin', {
      type: 'video/webm',
      lastModified: 1700000000000,
    });

    const chunks = await buildAttachmentChunkMessages(file, { chunkBytes: 256 * 1024, attachmentId: 'att_test' });

    expect(chunks.length).toBe(3);
    expect(chunks[0]).toMatchObject({
      type: 'attachment_chunk',
      attachmentId: 'att_test',
      fileName: 'big.bin',
      mimeType: 'video/webm',
      sizeBytes: 600000,
      chunkIndex: 0,
      chunkTotal: 3,
    });
    expect(chunks[2].chunkIndex).toBe(2);
    expect(chunks[2].chunkTotal).toBe(3);
    expect(chunks[0].data.length).toBeGreaterThan(0);
  });

  it('creates non-empty attachment id', () => {
    const file = { name: 'a.png', size: 10, lastModified: 1 };
    vi.spyOn(Math, 'random').mockReturnValue(0.123456);
    const id = createAttachmentId(file);
    expect(id.startsWith('att_')).toBe(true);
    expect(id).toContain('_10_');
  });
});
