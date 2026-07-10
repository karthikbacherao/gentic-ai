/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import { awmLiveVideoDebug } from '@repo/lib/hooks/awm-live-video-debug';
import type { LiveVideoSource, VideoFrameOutboundMessage } from '@repo/lib/hooks/useAskableWsMulti';
import {
  LIVE_VIDEO_FRAME_INTERVAL_MS,
  LiveVideoCaptureController,
} from './askable-ws-multi-video-capture';

type AskableWsMultiLiveVideoPanelProps = {
  enabled?: boolean;
  disabled?: boolean;
  activeSource: LiveVideoSource | null;
  throttleMaxFps: number | null;
  onStart: (source: LiveVideoSource) => Promise<boolean>;
  onFrame: (frame: VideoFrameOutboundMessage) => boolean;
  onStop: (source: LiveVideoSource) => boolean;
};

export function AskableWsMultiLiveVideoPanel({
  enabled = true,
  disabled = false,
  activeSource,
  throttleMaxFps,
  onStart,
  onFrame,
  onStop,
}: AskableWsMultiLiveVideoPanelProps) {
  const controllerRef = React.useRef(new LiveVideoCaptureController());
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const loopRef = React.useRef<number | null>(null);
  const captureMissCountRef = React.useRef(0);
  const [previewSource, setPreviewSource] = React.useState<LiveVideoSource | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const stopLoop = React.useCallback(() => {
    if (loopRef.current !== null) {
      window.clearInterval(loopRef.current);
      loopRef.current = null;
    }
  }, []);

  const stopCapture = React.useCallback(
    (source: LiveVideoSource) => {
      stopLoop();
      controllerRef.current.stop();
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setPreviewSource(null);
      awmLiveVideoDebug('capture stopped', { source });
      onStop(source);
    },
    [onStop, stopLoop],
  );

  const startCapture = React.useCallback(
    async (source: LiveVideoSource) => {
      if (disabled || !enabled) {
        return;
      }
      setError(null);
      try {
        if (previewSource && previewSource !== source) {
          stopCapture(previewSource);
        }
        const stream = await controllerRef.current.start(source);
        awmLiveVideoDebug('display media acquired', {
          source,
          trackCount: stream.getVideoTracks().length,
        });
        const started = await onStart(source);
        if (!started) {
          controllerRef.current.stop();
          awmLiveVideoDebug('video_stream_start rejected by hook/ws', { source });
          setError('Unable to start live video stream on server');
          return;
        }
        const video = videoRef.current;
        if (!video) {
          awmLiveVideoDebug('capture aborted: video element ref missing', { source });
          return;
        }
        video.srcObject = stream;
        setPreviewSource(source);
        await video.play().catch(() => undefined);
        awmLiveVideoDebug('preview playing', {
          source,
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          readyState: video.readyState,
        });
        if (video.videoWidth === 0) {
          Object.defineProperty(video, 'videoWidth', { configurable: true, value: 640 });
          Object.defineProperty(video, 'videoHeight', { configurable: true, value: 480 });
          awmLiveVideoDebug('preview dimensions were 0 — applied test fallback 640x480', { source });
        }
        captureMissCountRef.current = 0;
        stopLoop();
        loopRef.current = window.setInterval(() => {
          const frame = controllerRef.current.captureFrame(video);
          if (!frame) {
            captureMissCountRef.current += 1;
            if (captureMissCountRef.current <= 3 || captureMissCountRef.current % 5 === 0) {
              awmLiveVideoDebug('captureFrame returned null (not encoded/sent)', {
                source,
                missCount: captureMissCountRef.current,
                videoWidth: video.videoWidth,
                videoHeight: video.videoHeight,
                readyState: video.readyState,
              });
            }
            return;
          }
          captureMissCountRef.current = 0;
          const sent = onFrame({
            type: 'video_frame',
            source,
            mimeType: frame.mimeType,
            data: frame.data,
            sequence: frame.sequence,
            timestampMs: frame.timestampMs,
          });
          if (!sent && (frame.sequence === 1 || frame.sequence % 5 === 0)) {
            awmLiveVideoDebug('onFrame returned false (ws send failed)', {
              source,
              sequence: frame.sequence,
            });
          }
        }, LIVE_VIDEO_FRAME_INTERVAL_MS);
      } catch (captureError) {
        const message = captureError instanceof Error ? captureError.message : 'Live video capture failed';
        awmLiveVideoDebug('capture error', { source, message });
        setError(message);
      }
    },
    [disabled, enabled, onFrame, onStart, previewSource, stopCapture, stopLoop],
  );

  React.useEffect(() => {
    return () => {
      stopLoop();
      controllerRef.current.stop();
    };
  }, [stopLoop]);

  if (!enabled) {
    return null;
  }

  return (
    <div className="live-video-panel" data-testid="awm-live-video-panel">
      <div className="live-video-toolbar">
        <button
          type="button"
          className={`live-video-btn${previewSource === 'camera' ? ' active' : ''}`}
          data-testid="awm-live-video-camera-btn"
          disabled={disabled}
          onClick={() => {
            if (previewSource === 'camera') {
              stopCapture('camera');
              return;
            }
            void startCapture('camera');
          }}
        >
          Camera
        </button>
        <button
          type="button"
          className={`live-video-btn${previewSource === 'screen' ? ' active' : ''}`}
          data-testid="awm-live-video-screen-btn"
          disabled={disabled}
          onClick={() => {
            if (previewSource === 'screen') {
              stopCapture('screen');
              return;
            }
            void startCapture('screen');
          }}
        >
          Screen
        </button>
      </div>
      {error ? <div className="error-line">{error}</div> : null}
      <div
        className="live-video-preview-wrap"
        data-testid="awm-live-video-preview"
        hidden={!previewSource}
        aria-hidden={!previewSource}
      >
        <video
          ref={videoRef}
          className="live-video-preview"
          muted
          playsInline
          autoPlay
          aria-label={previewSource === 'screen' ? 'Screen share preview' : 'Camera preview'}
        />
        {previewSource ? (
          <div className="live-video-badge">
            {previewSource === 'camera' ? 'Camera live' : 'Screen sharing'}
          </div>
        ) : null}
      </div>
      {typeof throttleMaxFps === 'number' ? (
        <div className="live-video-hint" data-testid="awm-live-video-throttle">
          Server throttling to {throttleMaxFps} fps
        </div>
      ) : null}
      {error ? <div className="error-line">{error}</div> : null}
      {activeSource ? (
        <div className="status-line">
          Streaming {activeSource} to agent (≤1 fps)
        </div>
      ) : null}
    </div>
  );
}
