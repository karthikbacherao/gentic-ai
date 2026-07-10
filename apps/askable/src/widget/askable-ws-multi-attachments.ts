/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import type { AttachmentChunkOutboundMessage } from '@repo/lib/hooks/useAskableWsMulti';

export const ATTACHMENT_CHUNK_BYTES = 256 * 1024;

export async function buildAttachmentChunkMessages(
  file: File,
  options: { chunkBytes?: number; attachmentId?: string } = {},
): Promise<AttachmentChunkOutboundMessage[]> {
  const chunkBytes = options.chunkBytes ?? ATTACHMENT_CHUNK_BYTES;
  const attachmentId = options.attachmentId ?? createAttachmentId(file);
  const uint8 = new Uint8Array(await file.arrayBuffer());
  const total = Math.ceil(uint8.length / chunkBytes) || 1;
  const mimeType = file.type || 'application/octet-stream';

  const messages: AttachmentChunkOutboundMessage[] = [];
  for (let i = 0; i < total; i += 1) {
    const start = i * chunkBytes;
    const end = Math.min(uint8.length, start + chunkBytes);
    const slice = uint8.subarray(start, end);
    messages.push({
      type: 'attachment_chunk',
      attachmentId,
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      chunkIndex: i,
      chunkTotal: total,
      data: uint8ToBase64(slice),
    });
  }
  return messages;
}

export function createAttachmentId(file: { name: string; size: number; lastModified?: number }): string {
  const ts = typeof file.lastModified === 'number' ? file.lastModified : Date.now();
  return `att_${ts}_${file.size}_${Math.random().toString(36).slice(2, 8)}`;
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
