/**
 * Multimodal perf events (Phase 5) — first token, attachment upload, video fps.
 */

import { PERF } from '@/lib/perf/perf-instrumentation';

export const MULTIMODAL_PERF_EVENTS = {
  TEXT_FIRST_TOKEN: 'multimodal.text.first_token.ms',
  ATTACHMENT_UPLOAD: 'multimodal.attachment.upload.ms',
  VIDEO_FRAME_FPS: 'multimodal.video.frame.fps',
} as const;

export type MultimodalPerfFields = {
  sessionId?: string;
  siteId?: string;
  tenantId?: string;
  traceCorrelationId?: string;
  turnId?: string;
  attachmentId?: string;
  source?: string;
  valueMs?: number;
  fps?: number;
};

function baseFields(fields: MultimodalPerfFields): Record<string, unknown> {
  return {
    ...(fields.sessionId ? { sessionId: fields.sessionId } : {}),
    ...(fields.siteId ? { siteId: fields.siteId } : {}),
    ...(fields.tenantId ? { tenantId: fields.tenantId } : {}),
    ...(fields.traceCorrelationId ? { traceCorrelationId: fields.traceCorrelationId } : {}),
    ...(fields.turnId ? { turnId: fields.turnId } : {}),
    ...(fields.attachmentId ? { attachmentId: fields.attachmentId } : {}),
    ...(fields.source ? { source: fields.source } : {}),
  };
}

export function startTextFirstTokenMeasure(fields: MultimodalPerfFields): void {
  PERF.measure(MULTIMODAL_PERF_EVENTS.TEXT_FIRST_TOKEN, 'start', baseFields(fields));
}

export function endTextFirstTokenMeasure(fields: MultimodalPerfFields): void {
  PERF.measure(MULTIMODAL_PERF_EVENTS.TEXT_FIRST_TOKEN, 'end', baseFields(fields));
}

export function startAttachmentUploadMeasure(fields: MultimodalPerfFields): void {
  PERF.measure(MULTIMODAL_PERF_EVENTS.ATTACHMENT_UPLOAD, 'start', baseFields(fields));
}

export function endAttachmentUploadMeasure(fields: MultimodalPerfFields): void {
  PERF.measure(MULTIMODAL_PERF_EVENTS.ATTACHMENT_UPLOAD, 'end', baseFields(fields));
}

export function logVideoFrameFps(fields: MultimodalPerfFields & { fps: number }): void {
  PERF.measure(MULTIMODAL_PERF_EVENTS.VIDEO_FRAME_FPS, 'end', {
    ...baseFields(fields),
    fps: fields.fps,
    valueMs: fields.fps > 0 ? Math.round(1000 / fields.fps) : undefined,
  });
}
