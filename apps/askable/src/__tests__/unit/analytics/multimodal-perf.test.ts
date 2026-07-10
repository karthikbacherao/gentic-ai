import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const measureMock = vi.fn();

vi.mock('@/lib/perf/perf-instrumentation', () => ({
  PERF: {
    measure: (...args: unknown[]) => measureMock(...args),
  },
}));

import {
  MULTIMODAL_PERF_EVENTS,
  endAttachmentUploadMeasure,
  endTextFirstTokenMeasure,
  logVideoFrameFps,
  startAttachmentUploadMeasure,
  startTextFirstTokenMeasure,
} from '@/lib/multimodal/multimodal-perf';

describe('multimodal perf events (P5-U02)', () => {
  beforeEach(() => {
    process.env.ASKABLE_PERF_INSTRUMENTATION = '1';
    measureMock.mockClear();
  });

  afterEach(() => {
    delete process.env.ASKABLE_PERF_INSTRUMENTATION;
  });

  it('includes traceCorrelationId on first-token measure', () => {
    startTextFirstTokenMeasure({
      sessionId: 'sess_1',
      traceCorrelationId: 'trace_corr_1',
      turnId: 'turn_1',
    });
    endTextFirstTokenMeasure({
      sessionId: 'sess_1',
      traceCorrelationId: 'trace_corr_1',
      turnId: 'turn_1',
    });

    expect(measureMock).toHaveBeenCalledWith(
      MULTIMODAL_PERF_EVENTS.TEXT_FIRST_TOKEN,
      'start',
      expect.objectContaining({ traceCorrelationId: 'trace_corr_1', turnId: 'turn_1' }),
    );
    expect(measureMock).toHaveBeenCalledWith(
      MULTIMODAL_PERF_EVENTS.TEXT_FIRST_TOKEN,
      'end',
      expect.objectContaining({ traceCorrelationId: 'trace_corr_1', turnId: 'turn_1' }),
    );
  });

  it('records attachment upload duration fields', () => {
    startAttachmentUploadMeasure({
      sessionId: 'sess_1',
      attachmentId: 'att_1',
      traceCorrelationId: 'trace_corr_2',
    });
    endAttachmentUploadMeasure({
      sessionId: 'sess_1',
      attachmentId: 'att_1',
      traceCorrelationId: 'trace_corr_2',
    });

    expect(measureMock).toHaveBeenCalledWith(
      MULTIMODAL_PERF_EVENTS.ATTACHMENT_UPLOAD,
      'end',
      expect.objectContaining({ attachmentId: 'att_1', traceCorrelationId: 'trace_corr_2' }),
    );
  });

  it('records live video fps samples', () => {
    logVideoFrameFps({
      sessionId: 'sess_1',
      traceCorrelationId: 'trace_corr_3',
      fps: 0.95,
      source: 'screen',
    });

    expect(measureMock).toHaveBeenCalledWith(
      MULTIMODAL_PERF_EVENTS.VIDEO_FRAME_FPS,
      'end',
      expect.objectContaining({
        traceCorrelationId: 'trace_corr_3',
        fps: 0.95,
        source: 'screen',
      }),
    );
  });
});
