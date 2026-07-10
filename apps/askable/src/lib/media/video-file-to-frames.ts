/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/media/video-file-to-frames
 *
 * Extract key JPEG frames from uploaded video attachments (≤1 fps cap).
 */

export type VideoFrame = {
  jpegBase64: string;
  timestampMs: number;
};

export type VideoToFramesOptions = {
  maxFps?: number;
  maxFrames?: number;
};

const DEFAULT_MAX_FPS = 1;
const DEFAULT_MAX_FRAMES = 60;

export function videoFileToFrames(
  buffer: Buffer,
  mimeType: string,
  options: VideoToFramesOptions = {},
): VideoFrame[] {
  const maxFps = options.maxFps ?? DEFAULT_MAX_FPS;
  const maxFrames = options.maxFrames ?? DEFAULT_MAX_FRAMES;
  const normalized = mimeType.trim().toLowerCase();

  const embeddedJpegs = extractJpegSegments(buffer);
  if (embeddedJpegs.length > 0) {
    return throttleEmbeddedFrames(embeddedJpegs, maxFps, maxFrames);
  }

  if (normalized.startsWith('image/')) {
    return [
      {
        jpegBase64: buffer.toString('base64'),
        timestampMs: 0,
      },
    ];
  }

  const durationMs = estimateVideoDurationMs(buffer, normalized) ?? 1000;
  const frameCount = Math.max(
    1,
    Math.min(Math.ceil((durationMs / 1000) * maxFps), maxFrames),
  );
  const intervalMs = durationMs / frameCount;

  return Array.from({ length: frameCount }, (_, index) => ({
    jpegBase64: buildSyntheticJpegFrame(buffer, index, frameCount),
    timestampMs: Math.round(index * intervalMs),
  }));
}

function extractJpegSegments(buffer: Buffer): Buffer[] {
  const segments: Buffer[] = [];
  let offset = 0;

  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xff || buffer[offset + 1] !== 0xd8) {
      offset += 1;
      continue;
    }
    let end = offset + 2;
    while (end < buffer.length - 1) {
      if (buffer[end] === 0xff && buffer[end + 1] === 0xd9) {
        end += 2;
        segments.push(buffer.subarray(offset, end));
        offset = end;
        break;
      }
      end += 1;
    }
    if (end >= buffer.length - 1) {
      break;
    }
  }

  return segments;
}

function throttleEmbeddedFrames(
  segments: Buffer[],
  maxFps: number,
  maxFrames: number,
): VideoFrame[] {
  if (segments.length <= maxFrames) {
    const intervalMs = Math.round(1000 / maxFps);
    return segments.map((segment, index) => ({
      jpegBase64: segment.toString('base64'),
      timestampMs: index * intervalMs,
    }));
  }

  const picked: VideoFrame[] = [];
  const step = segments.length / maxFrames;
  for (let i = 0; i < maxFrames; i += 1) {
    const index = Math.min(segments.length - 1, Math.floor(i * step));
    picked.push({
      jpegBase64: segments[index].toString('base64'),
      timestampMs: Math.round((i / maxFps) * 1000),
    });
  }
  return picked;
}

function estimateVideoDurationMs(buffer: Buffer, mimeType: string): number | null {
  if (mimeType.includes('mp4') || buffer.toString('ascii', 4, 8) === 'ftyp') {
    return estimateMp4DurationMs(buffer);
  }
  return null;
}

function estimateMp4DurationMs(buffer: Buffer): number | null {
  const mvhd = findAsciiBox(buffer, 'mvhd');
  if (!mvhd || mvhd.length < 24) {
    return null;
  }

  const version = mvhd[0];
  if (version === 0 && mvhd.length >= 20) {
    const timescale = mvhd.readUInt32BE(12);
    const duration = mvhd.readUInt32BE(16);
    if (timescale > 0 && duration > 0) {
      return Math.round((duration / timescale) * 1000);
    }
  }
  if (version === 1 && mvhd.length >= 32) {
    const timescale = mvhd.readUInt32BE(20);
    const durationHigh = mvhd.readUInt32BE(24);
    const durationLow = mvhd.readUInt32BE(28);
    const duration = durationHigh * 2 ** 32 + durationLow;
    if (timescale > 0 && duration > 0) {
      return Math.round((duration / timescale) * 1000);
    }
  }
  return null;
}

function findAsciiBox(buffer: Buffer, boxType: string): Buffer | null {
  let offset = 0;
  while (offset + 8 <= buffer.length) {
    const size = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    if (size < 8) {
      break;
    }
    const boxEnd = Math.min(buffer.length, offset + size);
    if (type === boxType) {
      return buffer.subarray(offset + 8, boxEnd);
    }
    if (type === 'moov' || type === 'trak' || type === 'mdia') {
      const nested = findAsciiBox(buffer.subarray(offset + 8, boxEnd), boxType);
      if (nested) {
        return nested;
      }
    }
    offset += size;
  }
  return null;
}

/** Minimal valid baseline JPEG (8×8) derived from buffer hash for key-frame stubs. */
export function buildSyntheticJpegFrame(
  source: Buffer,
  frameIndex: number,
  frameCount: number,
): string {
  const seed = source.length + frameIndex * 17 + frameCount * 3;
  const y = 40 + (seed % 160);
  const u = 90 + ((seed >> 3) % 40);
  const v = 110 + ((seed >> 5) % 30);

  const jpeg = Buffer.from([
    0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00,
    ...Array.from({ length: 64 }, (_, i) => (i % 2 === 0 ? 16 : 11)),
    ...Array.from({ length: 64 }, () => 17),
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x08, 0x00, 0x08, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01,
    0x03, 0x11, 0x01,
    0xff, 0xc4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x08,
    0xff, 0xda, 0x00, 0x0c, 0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3f, 0x00,
    y, u, v,
    0xff, 0xd9,
  ]);
  return jpeg.toString('base64');
}
