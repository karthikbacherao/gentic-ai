/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/protocols/attachment-handler
 */

import { validateAttachment } from '@/lib/media/attachment-validator';

export type AttachmentChunkMessage = {
  type: 'attachment_chunk';
  attachmentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  chunkIndex: number;
  chunkTotal: number;
  data: string; // base64 chunk payload
};

export type AttachmentAcceptedMessage = {
  type: 'attachment_accepted';
  attachmentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type AttachmentRejectedMessage = {
  type: 'attachment_rejected';
  attachmentId?: string;
  reason: string;
};

export type CompletedAttachment = {
  attachmentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
};

type ChunkState = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  chunkTotal: number;
  chunks: Map<number, Buffer>;
};

export type ChunkAssembleResult =
  | { status: 'pending'; receivedChunks: number; chunkTotal: number }
  | { status: 'completed'; attachment: CompletedAttachment }
  | { status: 'rejected'; reason: string };

export class AttachmentChunkAssembler {
  private readonly states = new Map<string, ChunkState>();

  constructor(private readonly options: { maxBytes?: number } = {}) {}

  acceptChunk(chunk: AttachmentChunkMessage): ChunkAssembleResult {
    if (!chunk.attachmentId?.trim()) {
      return { status: 'rejected', reason: 'attachmentId is required' };
    }
    if (chunk.chunkTotal < 1 || !Number.isInteger(chunk.chunkTotal)) {
      return { status: 'rejected', reason: 'chunkTotal must be a positive integer' };
    }
    if (chunk.chunkIndex < 0 || chunk.chunkIndex >= chunk.chunkTotal || !Number.isInteger(chunk.chunkIndex)) {
      return { status: 'rejected', reason: 'chunkIndex out of range' };
    }

    const validation = validateAttachment(
      { mimeType: chunk.mimeType, sizeBytes: chunk.sizeBytes, fileName: chunk.fileName },
      { maxBytes: this.options.maxBytes },
    );
    if (validation.ok === false) {
      return { status: 'rejected', reason: validation.reason };
    }

    let state = this.states.get(chunk.attachmentId);
    if (!state) {
      state = {
        fileName: chunk.fileName,
        mimeType: validation.normalizedMimeType,
        sizeBytes: chunk.sizeBytes,
        chunkTotal: chunk.chunkTotal,
        chunks: new Map<number, Buffer>(),
      };
      this.states.set(chunk.attachmentId, state);
    }

    if (state.chunkTotal !== chunk.chunkTotal) {
      this.states.delete(chunk.attachmentId);
      return { status: 'rejected', reason: 'chunkTotal mismatch for attachmentId' };
    }

    if (state.mimeType !== validation.normalizedMimeType || state.fileName !== chunk.fileName) {
      this.states.delete(chunk.attachmentId);
      return { status: 'rejected', reason: 'attachment metadata mismatch across chunks' };
    }

    const decoded = decodeBase64Chunk(chunk.data);
    if (!decoded) {
      return { status: 'rejected', reason: 'Invalid base64 chunk payload' };
    }

    state.chunks.set(chunk.chunkIndex, decoded);

    if (state.chunks.size < state.chunkTotal) {
      return { status: 'pending', receivedChunks: state.chunks.size, chunkTotal: state.chunkTotal };
    }

    const ordered: Buffer[] = [];
    for (let i = 0; i < state.chunkTotal; i += 1) {
      const part = state.chunks.get(i);
      if (!part) {
        return { status: 'rejected', reason: 'Missing chunk during final assembly' };
      }
      ordered.push(part);
    }

    const buffer = Buffer.concat(ordered);
    if (buffer.length > state.sizeBytes + 4 || buffer.length < Math.max(1, state.sizeBytes - 4)) {
      this.states.delete(chunk.attachmentId);
      return { status: 'rejected', reason: 'Assembled payload size mismatch' };
    }

    const attachment: CompletedAttachment = {
      attachmentId: chunk.attachmentId,
      fileName: state.fileName,
      mimeType: state.mimeType,
      sizeBytes: state.sizeBytes,
      buffer,
    };

    this.states.delete(chunk.attachmentId);
    return { status: 'completed', attachment };
  }

  clear(attachmentId: string): void {
    this.states.delete(attachmentId);
  }
}

function decodeBase64Chunk(data: string): Buffer | null {
  if (typeof data !== 'string' || !data) {
    return null;
  }
  try {
    return Buffer.from(data, 'base64');
  } catch {
    return null;
  }
}
