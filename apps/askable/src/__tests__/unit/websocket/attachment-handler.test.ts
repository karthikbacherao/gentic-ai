/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — websocket attachment chunk reassembly (P2-U03).
 */

import { describe, expect, it } from 'vitest';

import {
  AttachmentChunkAssembler,
  type AttachmentChunkMessage,
} from '@/lib/websocket/protocols/attachment-handler';

function chunkMessage(overrides: Partial<AttachmentChunkMessage>): AttachmentChunkMessage {
  return {
    type: 'attachment_chunk',
    attachmentId: 'att_1',
    fileName: 'image.png',
    mimeType: 'image/png',
    sizeBytes: 11,
    chunkIndex: 0,
    chunkTotal: 2,
    data: Buffer.from('hello ').toString('base64'),
    ...overrides,
  };
}

describe('attachment-handler (Phase 2)', () => {
  it('P2-U03: reassembles chunked attachment in order', () => {
    const assembler = new AttachmentChunkAssembler();

    const first = assembler.acceptChunk(
      chunkMessage({ chunkIndex: 0, chunkTotal: 2, data: Buffer.from('hello ').toString('base64') }),
    );
    expect(first).toMatchObject({ status: 'pending', receivedChunks: 1, chunkTotal: 2 });

    const second = assembler.acceptChunk(
      chunkMessage({ chunkIndex: 1, chunkTotal: 2, data: Buffer.from('world').toString('base64') }),
    );
    expect(second.status).toBe('completed');
    if (second.status === 'completed') {
      expect(second.attachment.buffer.toString('utf8')).toBe('hello world');
      expect(second.attachment.mimeType).toBe('image/png');
    }
  });

  it('P2-U03: rejects mismatched chunkTotal for same attachmentId', () => {
    const assembler = new AttachmentChunkAssembler();

    assembler.acceptChunk(chunkMessage({ chunkIndex: 0, chunkTotal: 2 }));
    const result = assembler.acceptChunk(chunkMessage({ chunkIndex: 1, chunkTotal: 3 }));

    expect(result).toMatchObject({ status: 'rejected' });
    if (result.status === 'rejected') {
      expect(result.reason).toMatch(/chunkTotal mismatch/i);
    }
  });
});
